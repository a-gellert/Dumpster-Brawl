-- tests/test_lean.lua
local lean = require("game.core.lean")
local T = require("game.data.tuning")

local function eq(a, b, msg)
	if a ~= b then error((msg or "eq") .. ": expected " .. tostring(b) .. ", got " .. tostring(a)) end
end

local function near(a, b, eps, msg)
	if math.abs(a - b) > (eps or 0.001) then
		error((msg or "near") .. ": expected " .. tostring(b) .. ", got " .. tostring(a))
	end
end

-- new state
local s = lean.new(T)
eq(s.hp, T.fight.hp, "hp")
eq(s.grounded, true, "grounded")
eq(s.angle, 0, "angle")

-- oscillator stays bounded and moves
local min_a, max_a = 999, -999
for i = 1, 1200 do
	lean.step(s, 1 / 60, T)
	min_a = math.min(min_a, s.angle)
	max_a = math.max(max_a, s.angle)
end
if max_a <= 0 or min_a >= 0 then error("oscillator does not swing: " .. min_a .. ".." .. max_a) end
if max_a > T.lean.max_angle + 0.001 or min_a < -T.lean.max_angle - 0.001 then
	error("oscillator exceeds clamp")
end

-- jump right from positive angle
s = lean.new(T)
s.angle = 20
s.grounded = true
eq(lean.jump(s, T), true, "jump accepted")
if not (s.vx > 0) then error("positive lean should jump right") end
if not (s.vy > 0) then error("jump should go up") end
eq(s.grounded, false, "airborne")

-- deadzone jump is vertical
s = lean.new(T)
s.angle = 2
s.grounded = true
lean.jump(s, T)
eq(s.vx, 0, "deadzone vx")

-- landing resets vertical speed and keeps grounded
s = lean.new(T)
s.grounded = false
s.vx = 100
s.vy = -50
lean.on_land(s, T)
eq(s.grounded, true, "landed")
eq(s.vy, 0, "landed vy")
near(s.vx, 35, 0.001, "landed vx")

-- hit adds angular impulse
s = lean.new(T)
local before = s.ang_vel
lean.on_hit(s, 1, T)
if not (s.ang_vel > before) then error("hit should add impulse") end

-- strong impulse can exceed the base sway but stays under the hard limit
s = lean.new(T)
s.angle = 20
s.ang_vel = 220
local peak = 20
for i = 1, 120 do
	lean.step(s, 1 / 60, T)
	peak = math.max(peak, math.abs(s.angle))
end
if peak <= T.lean.max_angle then error("impulse did not exceed base angle: " .. peak) end
if peak > T.lean.hard_limit + 0.001 then error("impulse exceeded hard limit") end

-- hard clamp
s = lean.new(T)
s.ang_vel = 10000
lean.step(s, 1, T)
if math.abs(s.angle) > T.lean.hard_limit + 0.001 then error("hard clamp failed") end

-- topple at strong lean
s = lean.new(T)
s.angle = T.hit.topple_angle + 1
lean.on_hit(s, 1, T)
if not (s.toppled > 0) then error("strong lean should topple") end

-- spinning turns the arm, bends the elbow, and the direction flips on the next spin
s = lean.new(T)
s.spinning = true
s.spin_dir = 1
local a0 = s.arm_front
lean.step(s, 0.02, T)
if not (s.arm_front > a0) then error("spin should turn the arm one way") end
for i = 1, 60 do lean.step(s, 1 / 60, T) end
if not (s.elbow < 0) then error("spinning should bend the elbow back") end
s.spin_dir = -1
local a1 = s.arm_front
lean.step(s, 0.02, T)
if not (s.arm_front < a1) then error("spin direction should flip") end

-- a released arm and elbow stay where they were left
s = lean.new(T)
s.spinning = true
s.spin_dir = 1
for i = 1, 10 do lean.step(s, 1 / 60, T) end
s.spinning = false
s.arm_front_v = 0
s.elbow_v = 0
local held = s.arm_front
local held_elbow = s.elbow
for i = 1, 60 do lean.step(s, 1 / 60, T) end
if math.abs(s.arm_front - held) > 0.01 then error("arm should stay where released") end
if math.abs(s.elbow - held_elbow) > 0.01 then error("elbow should stay where released") end

-- topple ticks down
s.toppled = 0.1
lean.tick_status(s, 0.05)
if not (s.toppled > 0 and s.toppled < 0.1) then error("topple timer") end
lean.tick_status(s, 0.2)
eq(s.toppled, 0, "topple ended")

-- stamina drains during a spin, and empty stamina blocks damage for a second
s = lean.new(T)
s.spinning = true
local guard = 0
while s.spinning and guard < 1000 do
	lean.step(s, 1 / 60, T)
	lean.tick_status(s, 1 / 60)
	guard = guard + 1
end
if s.spinning then error("spin did not exhaust stamina") end
if s.stamina > 0.001 then error("stamina should be empty") end
if not (s.exhausted > 0) then error("exhausted timer should start") end
if lean.can_damage(s) then error("exhausted fighter should not deal damage") end
for i = 1, 120 do
	lean.tick_status(s, 1 / 60)
	lean.step(s, 1 / 60, T)
end
if not lean.can_damage(s) then error("exhaustion should end") end
if not (s.stamina > 1) then error("stamina should regen") end

print("test_lean: OK")
