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
		attack = "idle",
		attack_t = 0,
		hit_done = false,
		attack_power = 0,
		charging = false,
		charge = 0,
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
	local limit = t.lean.hard_limit or (t.lean.max_angle * 2)
	s.angle = clamp(s.angle + s.ang_vel * dt, -limit, limit)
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

function M.on_attack(s, t)
	s.ang_vel = s.ang_vel - s.facing * t.attack.recoil
	s.vx = (s.vx or 0) - s.facing * (t.attack.recoil_push or 0)
end

function M.on_hit(s, dir, t)
	s.ang_vel = s.ang_vel + dir * t.hit.impulse
	if math.abs(s.angle) > t.hit.topple_angle then
		s.toppled = t.hit.stun
	end
end

function M.tick_status(s, dt)
	if s.toppled > 0 then
		s.toppled = math.max(0, s.toppled - dt)
	end
end

return M
