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
		toppled = 0,
		weapon = nil,
		bot_timer = 0,
		squash = 0,
		flash = 0,
	}
end

function M.step(s, dt, t)
	s.phase = (s.phase or 0) + t.lean.omega * dt
	local target = t.lean.max_angle * math.sin(s.phase)
	local acc = -t.lean.stiffness * (s.angle - target) - t.lean.damping * s.ang_vel
	s.ang_vel = s.ang_vel + acc * dt
	s.angle = clamp(s.angle + s.ang_vel * dt, -t.lean.max_angle, t.lean.max_angle)
end

function M.jump(s, t)
	if not s.grounded or s.toppled > 0 then return false end
	local rad = math.rad(s.angle)
	if math.abs(s.angle) < t.lean.deadzone then
		s.vx = 0
	else
		s.vx = math.sin(rad) * t.jump.vx
	end
	s.vy = t.jump.vy
	s.grounded = false
	return true
end

function M.on_land(s, t)
	s.grounded = true
	s.vy = 0
	local kick = clamp(s.vx / 300, -1, 1) * t.jump.landing_kick
	s.ang_vel = s.ang_vel + kick
	s.vx = 0
	s.squash = 0.12
end

function M.on_attack(s, t)
	s.ang_vel = s.ang_vel - s.facing * t.attack.recoil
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
