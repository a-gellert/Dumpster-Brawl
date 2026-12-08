-- game/core/lean.lua
-- Пружина наклона неваляшки. Чистая математика без Defold API.
-- Угол хранится в градусах, угловая скорость — в градусах в секунду.
local M = {}

local function clamp(v, lo, hi)
	if v < lo then return lo end
	if v > hi then return hi end
	return v
end

function M.new(t, angle)
	return {
		angle = angle or 0,
		ang_vel = 0,
		phase = 0,
		grounded = true,
		x = 0,
		y = 0,
		vx = 0,
		vy = 0,
		facing = 1,
		hp = t.fight.hp,
		spinning = false,
		hit_cd = 0,
		prop_cd = 0,
		spin_hold = 0,
		spin_cd = 0,
		spin_screen = 1,
		spin_dir = 1,
		stamina = (t.stamina and t.stamina.max) or 100,
		exhausted = 0,
		arm_front = 24,
		arm_front_v = 0,
		elbow = 18,
		elbow_v = 0,
		arm_back = -15,
		arm_back_v = 0,
		head_lag = 0,
		head_lag_v = 0,
		ragdoll = 0,
		toppled = 0,
		weapon = nil,
		bot_timer = 0,
		squash = 0,
		flash = 0,
	}
end

function M.step(s, dt, t)
	s.phase = (s.phase or 0) + t.lean.omega * dt
	local target
	if not s.grounded and s.launch_angle then
		target = s.launch_angle
	else
		target = t.lean.max_angle * math.sin(s.phase)
	end
	local acc = -t.lean.stiffness * (s.angle - target) - t.lean.damping * s.ang_vel
	s.ang_vel = s.ang_vel + acc * dt
	local limit = ((s.ragdoll or 0) > 0 or (s.toppled or 0) > 0) and 70 or (t.lean.hard_limit or (t.lean.max_angle * 2))
	s.angle = clamp(s.angle + s.ang_vel * dt, -limit, limit)

	local damp = (s.ragdoll or 0) > 0 and 2.5 or 8
	local k = 90
	if (s.toppled or 0) > 0 then s.spinning = false end
	local st = t.stamina
	if st then
		if s.spinning then
			s.stamina = math.max(0, (s.stamina or st.max) - (st.drain or 45) * dt)
			if s.stamina <= 0 then
				s.spinning = false
				s.exhausted = st.exhaust_time or 1
			end
		elseif (s.exhausted or 0) <= 0 then
			s.stamina = math.min(st.max, (s.stamina or st.max) + (st.regen or 24) * dt)
		end
	end
	if s.spinning then
		s.arm_front_v = (s.spin_dir or 1) * (t.attack.spin_speed or 700)
		s.arm_front = s.arm_front + s.arm_front_v * dt
		if s.arm_front > 180 then s.arm_front = s.arm_front - 360 end
		if s.arm_front < -180 then s.arm_front = s.arm_front + 360 end
		local target = -26
		s.elbow_v = s.elbow_v + (-140 * (s.elbow - target) - 12 * s.elbow_v) * dt
		s.elbow = clamp(s.elbow + s.elbow_v * dt, -60, 60)
	else
		local hold_damp = (s.ragdoll or 0) > 0 and 2.5 or 5
		s.arm_front_v = s.arm_front_v * math.exp(-hold_damp * dt)
		if math.abs(s.arm_front_v) < 3 then s.arm_front_v = 0 end
		s.arm_front = s.arm_front + s.arm_front_v * dt
		s.elbow_v = s.elbow_v * math.exp(-hold_damp * dt)
		if math.abs(s.elbow_v) < 2 then s.elbow_v = 0 end
		s.elbow = clamp(s.elbow + s.elbow_v * dt, -60, 60)
	end
	s.arm_back_v = s.arm_back_v + (-k * (s.arm_back + 25) - damp * s.arm_back_v) * dt
	s.arm_back = clamp(s.arm_back + s.arm_back_v * dt, -160, 120)
	s.head_lag_v = s.head_lag_v + (-60 * s.head_lag - damp * s.head_lag_v) * dt
	s.head_lag = clamp(s.head_lag + s.head_lag_v * dt, -40, 40)
end

function M.jump(s, t)
	if not s.grounded or s.toppled > 0 then return false end
	local speed = t.jump.speed or 620
	local rad = math.rad(s.angle)
	if math.abs(s.angle) < t.lean.deadzone then
		s.vx = 0
		s.vy = speed
	else
		s.vx = math.sin(rad) * speed
		s.vy = math.cos(rad) * speed
	end
	s.grounded = false
	s.launch_angle = s.angle
	s.squash = -0.08
	return true
end

function M.on_land(s, t)
	s.grounded = true
	s.vy = 0
	local kick = clamp(s.vx / 300, -1, 1) * t.jump.landing_kick
	s.ang_vel = s.ang_vel + kick
	s.vx = s.vx * 0.35
	s.squash = 0.12
	s.launch_angle = nil
end

function M.on_hit(s, dir, t)
	s.ang_vel = s.ang_vel + dir * t.hit.impulse
	s.arm_front_v = s.arm_front_v + dir * 320
	s.elbow_v = s.elbow_v + dir * 220
	s.arm_back_v = s.arm_back_v - dir * 280
	s.head_lag_v = s.head_lag_v + dir * 220
	s.ragdoll = math.max(s.ragdoll or 0, t.hit.ragdoll or 0.55)
	if math.abs(s.angle) > t.hit.topple_angle then
		s.toppled = t.hit.stun
		s.ragdoll = math.max(s.ragdoll, t.hit.stun)
	end
end

function M.tick_status(s, dt)
	if s.toppled > 0 then
		s.toppled = math.max(0, s.toppled - dt)
	end
	if (s.ragdoll or 0) > 0 then
		s.ragdoll = math.max(0, s.ragdoll - dt)
	end
	if (s.exhausted or 0) > 0 then
		s.exhausted = math.max(0, s.exhausted - dt)
	end
	if (s.hit_cd or 0) > 0 then
		s.hit_cd = math.max(0, s.hit_cd - dt)
	end
	if (s.prop_cd or 0) > 0 then
		s.prop_cd = math.max(0, s.prop_cd - dt)
	end
	if (s.spin_cd or 0) > 0 then
		s.spin_cd = math.max(0, s.spin_cd - dt)
	end
end

function M.can_damage(s)
	return (s.exhausted or 0) <= 0
end

return M
