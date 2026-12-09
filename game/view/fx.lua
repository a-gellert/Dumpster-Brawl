-- game/view/fx.lua
-- Hit and movement effects built from pooled GUI nodes: comic burst, shock ring,
-- sparks, dust puffs, sweat drops, damage numbers, spin trails, stun stars,
-- a KO flash and trauma-based screen shake. Visual only: math.random is fine here,
-- gameplay never reads anything back from this module.
local motion = require("game.view.motion")

local M = {}

local POOLS = {
	spark = { frame = "spark", count = 56, w = 40, h = 10, add = true },
	puff = { frame = "puff", count = 32, w = 48, h = 48 },
	burst = { frame = "burst", count = 4, w = 140, h = 140 },
	ring = { frame = "ring", count = 6, w = 80, h = 80, add = true },
	drop = { frame = "drop", count = 12, w = 14, h = 19 },
}
local NUM_POOL = 6
local TRAIL = 7
local STARS = 3
local SHAKE_PX = 15

local HIT_COLOR = vmath.vector4(1.0, 0.86, 0.42, 1)
local SPARK_COLOR = vmath.vector4(1.0, 0.78, 0.36, 1)
local STAR_COLOR = vmath.vector4(1.0, 0.88, 0.3, 1)
local SWEAT_COLOR = vmath.vector4(0.72, 0.9, 1.0, 1)
local NUM_COLOR = vmath.vector4(1.0, 0.36, 0.30, 1)
local NUM_BIG = vmath.vector4(1.0, 0.82, 0.25, 1)
local NUM_OUTLINE = vmath.vector4(0.12, 0.04, 0.05, 1)

local function rnd(a, b)
	return a + (b - a) * math.random()
end

local function node(F, frame, w, h, add, parent)
	local n = gui.new_box_node(vmath.vector3(0, 0, 0), vmath.vector3(w, h, 0))
	gui.set_texture(n, "scene")
	gui.play_flipbook(n, frame)
	gui.set_pivot(n, gui.PIVOT_CENTER)
	if add then gui.set_blend_mode(n, gui.BLEND_ADD) end
	if parent then gui.set_parent(n, parent) end
	gui.set_enabled(n, false)
	return n
end

function M.create(opts)
	local F = { parent = opts.parent, W = opts.width, H = opts.height, ground = opts.ground,
		t = 0, dt = 0, trauma = 0, pools = {}, live = {}, fighters = {} }
	for kind, cfg in pairs(POOLS) do
		local pool = { i = 0, items = {} }
		for k = 1, cfg.count do
			pool.items[k] = { node = node(F, cfg.frame, cfg.w, cfg.h, cfg.add, F.parent), kind = kind, active = false }
		end
		F.pools[kind] = pool
	end
	F.nums = { i = 0, items = {} }
	for k = 1, NUM_POOL do
		local n = gui.new_text_node(vmath.vector3(0, 0, 0), "")
		gui.set_font(n, "main")
		gui.set_pivot(n, gui.PIVOT_CENTER)
		gui.set_outline(n, NUM_OUTLINE)
		gui.set_shadow(n, vmath.vector4(0, 0, 0, 0.5))
		if F.parent then gui.set_parent(n, F.parent) end
		gui.set_enabled(n, false)
		F.nums.items[k] = { node = n, kind = "num", active = false }
	end
	for i = 1, 2 do
		local fx = { trail = {}, hist = {}, stars = {}, sweat_t = 0, dust_t = 0 }
		for k = 1, TRAIL do fx.trail[k] = node(F, "spark", 10, 10, true, F.parent) end
		for k = 1, STARS do fx.stars[k] = node(F, "star", 22, 22, false, F.parent) end
		F.fighters[i] = fx
	end
	-- full-screen flash for knockouts: not parented, so it never shakes
	F.flash = gui.new_box_node(vmath.vector3(0, 0, 0), vmath.vector3(F.W, F.H, 0))
	gui.set_pivot(F.flash, gui.PIVOT_SW)
	gui.set_blend_mode(F.flash, gui.BLEND_ADD)
	gui.set_enabled(F.flash, false)
	F.flash_t = 0
	return F
end

local function take(pool)
	pool.i = pool.i % #pool.items + 1
	return pool.items[pool.i]
end

local function spawn(F, kind, p)
	local it = kind == "num" and take(F.nums) or take(F.pools[kind])
	for k, v in pairs(p) do it[k] = v end
	it.kind = kind
	it.t = 0
	it.vx, it.vy = it.vx or 0, it.vy or 0
	it.g = it.g or 0
	it.drag = it.drag or 0
	it.rot = it.rot or 0
	it.vr = it.vr or 0
	if not it.active then
		it.active = true
		table.insert(F.live, it)
	end
	gui.set_enabled(it.node, true)
	gui.set_color(it.node, it.color)
	if kind == "num" then gui.set_text(it.node, it.text) end
	M._place(it)
	return it
end

function M.shake(F, amount)
	F.trauma = math.min(1, F.trauma + amount)
end

-- x, y: contact point; dir: attacker facing (+1 right); power ~0.5..1.6; dmg: number or nil.
function M.hit(F, x, y, dir, power, dmg)
	power = power or 1
	local size = 120 * (0.75 + 0.35 * power)
	spawn(F, "burst", { x = x, y = y, life = 0.2, s0 = size * 0.45, s1 = size, rot = rnd(0, 360), vr = rnd(-90, 90),
		color = HIT_COLOR, mode = "pop" })
	spawn(F, "ring", { x = x, y = y, life = 0.3, s0 = 50, s1 = 230 * (0.6 + 0.4 * power),
		color = vmath.vector4(1, 0.95, 0.75, 0.75), mode = "grow" })
	local count = math.floor(7 + 5 * power)
	for _ = 1, count do
		local a = math.rad(rnd(-65, 65)) + (dir < 0 and math.pi or 0) + math.rad(rnd(-10, 25)) * dir
		local sp = rnd(360, 820) * (0.7 + 0.3 * power)
		spawn(F, "spark", { x = x, y = y, vx = math.cos(a) * sp, vy = math.sin(a) * sp + 120, g = 1100, drag = 2.5,
			life = rnd(0.22, 0.42), s0 = rnd(30, 48), s1 = 8, color = SPARK_COLOR, mode = "streak" })
	end
	for _ = 1, 2 do
		spawn(F, "puff", { x = x + rnd(-12, 12), y = y + rnd(-12, 12), vx = dir * rnd(40, 120), vy = rnd(20, 80), drag = 3,
			life = rnd(0.35, 0.5), s0 = 30, s1 = 64, color = vmath.vector4(1, 1, 1, 0.35), mode = "fade", rot = rnd(0, 360) })
	end
	if dmg and dmg > 0 then
		local big = power >= 1.2
		-- off to the far side of the defender, below the name and the "BAM" word
		spawn(F, "num", { x = x + dir * 105, y = y - 10, vx = dir * 70, vy = 200, g = 520, life = 0.75,
			s0 = big and 1.7 or 1.3, s1 = big and 1.25 or 1.0, color = big and NUM_BIG or NUM_COLOR, mode = "num",
			text = "-" .. tostring(dmg) })
	end
	M.shake(F, 0.22 + 0.2 * power)
end

function M.ko(F, x, y, dir)
	M.hit(F, x, y, dir, 1.6, nil)
	spawn(F, "burst", { x = x, y = y, life = 0.34, s0 = 120, s1 = 300, rot = rnd(0, 360), vr = 40,
		color = vmath.vector4(1, 1, 0.85, 1), mode = "pop" })
	spawn(F, "ring", { x = x, y = y, life = 0.5, s0 = 80, s1 = 520, color = vmath.vector4(1, 1, 1, 0.8), mode = "grow" })
	for _ = 1, 14 do
		local a = rnd(0, math.pi * 2)
		local sp = rnd(300, 700)
		spawn(F, "spark", { x = x, y = y, vx = math.cos(a) * sp, vy = math.sin(a) * sp + 160, g = 900, drag = 2,
			life = rnd(0.35, 0.6), s0 = rnd(36, 56), s1 = 8, color = SPARK_COLOR, mode = "streak" })
	end
	F.flash_t = 0.2
	gui.set_enabled(F.flash, true)
	M.shake(F, 1)
end

-- Ground dust: count puffs at (x, y); power scales spread and size.
function M.dust(F, x, y, count, power, color)
	power = power or 1
	for _ = 1, count do
		local side = math.random() < 0.5 and -1 or 1
		spawn(F, "puff", { x = x + side * rnd(10, 46), y = y + rnd(2, 12), vx = side * rnd(50, 170) * power,
			vy = rnd(20, 70), g = -30, drag = 3.5, life = rnd(0.4, 0.7), s0 = 26 * power, s1 = rnd(60, 90) * power,
			rot = rnd(0, 360), vr = rnd(-60, 60), color = color or vmath.vector4(0.8, 0.75, 0.7, 0.55), mode = "fade" })
	end
end

function M.splash(F, x, y, color)
	for _ = 1, 12 do
		local a = math.rad(rnd(60, 120))
		local sp = rnd(300, 620)
		spawn(F, "drop", { x = x + rnd(-20, 20), y = y, vx = math.cos(a) * sp, vy = math.sin(a) * sp, g = 1300,
			life = rnd(0.45, 0.7), s0 = 1.2, s1 = 0.8, color = color, mode = "drop" })
	end
	M.shake(F, 0.3)
end

local function finish(it)
	it.active = false
	gui.set_enabled(it.node, false)
end

local function step_item(it, dt)
	it.t = it.t + dt
	local k = it.t / it.life
	if k >= 1 then
		finish(it)
		return false
	end
	local damp = math.exp(-it.drag * dt)
	it.vx = it.vx * damp
	it.vy = (it.vy - it.g * dt) * damp
	it.x = it.x + it.vx * dt
	it.y = it.y + it.vy * dt
	it.rot = it.rot + it.vr * dt
	local n = it.node
	local c = it.color
	if it.mode == "pop" then
		local s = k < 0.3 and it.s0 + (it.s1 - it.s0) * (k / 0.3) * 1.15 or it.s1 * (1.15 - (k - 0.3) * 0.5)
		gui.set_size(n, vmath.vector3(s, s, 0))
		gui.set_color(n, vmath.vector4(c.x, c.y, c.z, k < 0.5 and 1 or (1 - k) * 2))
	elseif it.mode == "grow" then
		local e = 1 - (1 - k) * (1 - k)
		local s = it.s0 + (it.s1 - it.s0) * e
		gui.set_size(n, vmath.vector3(s, s, 0))
		gui.set_color(n, vmath.vector4(c.x, c.y, c.z, c.w * (1 - k)))
	elseif it.mode == "streak" then
		local speed = math.sqrt(it.vx * it.vx + it.vy * it.vy)
		local len = (it.s0 + (it.s1 - it.s0) * k) * math.min(1.6, 0.5 + speed / 600)
		gui.set_size(n, vmath.vector3(len, 9 * (1 - k * 0.6), 0))
		it.rot = math.deg(math.atan2(it.vy, it.vx))
		gui.set_color(n, vmath.vector4(c.x, c.y, c.z, 1 - k * k))
	elseif it.mode == "fade" then
		local s = it.s0 + (it.s1 - it.s0) * (1 - (1 - k) * (1 - k))
		gui.set_size(n, vmath.vector3(s, s, 0))
		gui.set_color(n, vmath.vector4(c.x, c.y, c.z, c.w * (1 - k)))
	elseif it.mode == "drop" then
		local s = it.s0 + (it.s1 - it.s0) * k
		gui.set_scale(n, vmath.vector3(s, s, 1))
		it.rot = math.deg(math.atan2(it.vy, it.vx)) - 90
		gui.set_color(n, vmath.vector4(c.x, c.y, c.z, k < 0.7 and 0.95 or (1 - k) * 3))
	elseif it.mode == "num" then
		local s = it.s1 + (it.s0 - it.s1) * math.max(0, 1 - k / 0.18)
		gui.set_scale(n, vmath.vector3(s, s, 1))
		gui.set_color(n, vmath.vector4(c.x, c.y, c.z, k < 0.6 and 1 or (1 - k) / 0.4))
	end
	gui.set_position(n, vmath.vector3(it.x, it.y, 0))
	if it.mode ~= "num" then gui.set_rotation(n, vmath.vector3(0, 0, it.rot)) end
	return true
end

-- First frame placement, so a fresh item never shows at its previous spot.
function M._place(it)
	step_item(it, 0)
end

-- dt: game time (slowed during hit-stop); real_dt: wall time for the shake.
-- Returns the world offset for the screen shake.
function M.update(F, dt, real_dt)
	F.dt = dt
	F.t = F.t + dt
	for i = #F.live, 1, -1 do
		local it = F.live[i]
		if not it.active or not step_item(it, dt) then
			table.remove(F.live, i)
		end
	end
	if F.flash_t > 0 then
		F.flash_t = math.max(0, F.flash_t - real_dt)
		gui.set_color(F.flash, vmath.vector4(1, 0.97, 0.9, 0.55 * F.flash_t / 0.2))
		if F.flash_t <= 0 then gui.set_enabled(F.flash, false) end
	end
	F.trauma = math.max(0, F.trauma - real_dt * 1.9)
	F.shake_t = (F.shake_t or 0) + real_dt
	if F.trauma <= 0 or motion.is_reduced() then
		return vmath.vector3(0, 0, 0)
	end
	local s = F.trauma * F.trauma * SHAKE_PX
	local t = F.shake_t
	return vmath.vector3(
		s * (math.sin(t * 61.7) * 0.6 + math.sin(t * 37.3 + 1.3) * 0.4),
		s * (math.sin(t * 53.1 + 2.1) * 0.6 + math.sin(t * 29.9) * 0.4),
		0)
end

-- Per-fighter extras: spin trail at the hand or weapon tip, stun stars, sweat.
-- i: 1 or 2; f: fighter state with head_x/head_y/tip_x/tip_y set by the renderer.
function M.fighter(F, i, f)
	local fx = F.fighters[i]
	local dt = F.dt
	local sc = f.scale or 1

	-- trail
	if f.spinning and f.tip_x then
		table.insert(fx.hist, 1, { f.tip_x, f.tip_y })
		if #fx.hist > TRAIL + 1 then table.remove(fx.hist) end
	elseif #fx.hist > 0 then
		table.remove(fx.hist)
	end
	for k = 1, TRAIL do
		local a, b = fx.hist[k], fx.hist[k + 1]
		local n = fx.trail[k]
		if a and b then
			local dx, dy = a[1] - b[1], a[2] - b[2]
			local len = math.sqrt(dx * dx + dy * dy)
			gui.set_enabled(n, len > 1)
			gui.set_position(n, vmath.vector3((a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5, 0))
			gui.set_rotation(n, vmath.vector3(0, 0, math.deg(math.atan2(dy, dx))))
			local w = 1 - (k - 1) / TRAIL
			gui.set_size(n, vmath.vector3(len + 14, 18 * sc * w, 0))
			gui.set_color(n, vmath.vector4(1, 0.93, 0.75, 0.42 * w))
		else
			gui.set_enabled(n, false)
		end
	end

	-- stun stars orbiting the head
	local stunned = (f.toppled or 0) > 0 and (f.hp or 1) > 0 and f.head_x
	for k = 1, STARS do
		local n = fx.stars[k]
		gui.set_enabled(n, stunned and true or false)
		if stunned then
			local a = F.t * 5.5 + k * 2.094
			local x = f.head_x + math.cos(a) * 46 * sc
			local y = f.head_y + 50 * sc + math.sin(a) * 12 * sc
			gui.set_position(n, vmath.vector3(x, y, 0))
			gui.set_rotation(n, vmath.vector3(0, 0, F.t * 200 + k * 40))
			local front = math.sin(a) < 0
			gui.set_color(n, vmath.vector4(STAR_COLOR.x, STAR_COLOR.y, STAR_COLOR.z, front and 1 or 0.55))
			local s = (front and 26 or 18) * sc
			gui.set_size(n, vmath.vector3(s, s, 0))
		end
	end

	-- sweat while exhausted
	if (f.exhausted or 0) > 0 and f.head_x then
		fx.sweat_t = fx.sweat_t - dt
		if fx.sweat_t <= 0 then
			fx.sweat_t = 0.14
			local side = math.random() < 0.5 and -1 or 1
			spawn(F, "drop", { x = f.head_x + side * 34 * sc, y = f.head_y + 26 * sc, vx = side * rnd(60, 140),
				vy = rnd(90, 180), g = 900, life = 0.55, s0 = 1.0, s1 = 0.7, color = SWEAT_COLOR, mode = "drop" })
		end
	end
end

function M.clear(F)
	if not F then return end
	for _, it in ipairs(F.live) do finish(it) end
	F.live = {}
	for _, fx in ipairs(F.fighters) do
		fx.hist = {}
		for _, n in ipairs(fx.trail) do gui.set_enabled(n, false) end
		for _, n in ipairs(fx.stars) do gui.set_enabled(n, false) end
	end
	F.trauma = 0
	F.flash_t = 0
	gui.set_enabled(F.flash, false)
end

return M
