-- game/view/scene.lua
-- Arena backdrop built from GUI nodes: sky, stars, moon or sun, a two-layer city,
-- haze, hedge, street lamps, indoor walls and windows, textured ground, grass,
-- pond and road. Colours come from arenas_db[id].scene; layout from game.core.scenery.
-- Nodes are created once (in depth order) and re-coloured per arena.
local scenery = require("game.core.scenery")

local M = {}

local W, H, GROUND = 1600, 900, 200
local STAR_POOL = 30
local WALL_COLS, WALL_ROWS, WALL_TILE = 7, 3, 256
local DOT_POOL = 12
local LAMP_POOL = 2
local WAVE_POOL = 6

local function v4(t, a)
	return vmath.vector4(t[1], t[2], t[3], a or 1)
end

local function mix(a, b, k, alpha)
	return vmath.vector4(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, alpha or 1)
end

local function scale(t, k, alpha)
	return vmath.vector4(t[1] * k, t[2] * k, t[3] * k, alpha or 1)
end

local PARENT = nil -- world root (screen shake moves it); nil for overlays

local function box(x, y, w, h, pivot)
	local n = gui.new_box_node(vmath.vector3(x, y, 0), vmath.vector3(w, h, 0))
	gui.set_pivot(n, pivot or gui.PIVOT_SW)
	if PARENT then gui.set_parent(n, PARENT) end
	return n
end

local function tex(x, y, w, h, frame, pivot, texture)
	local n = box(x, y, w, h, pivot)
	gui.set_texture(n, texture or "scene")
	gui.play_flipbook(n, frame)
	return n
end

local function add_blend(n)
	gui.set_blend_mode(n, gui.BLEND_ADD)
	return n
end

local function show(n, on)
	gui.set_enabled(n, on and true or false)
end

local function show_all(list, on)
	for _, n in ipairs(list) do show(n, on) end
end

-- Sky layers: drawn before the clouds.
function M.create_back(opts)
	W, H, GROUND = opts.width, opts.height, opts.ground
	PARENT = opts.parent
	local S = { t = 0 }
	S.sky_glow = tex(0, GROUND, W, H - GROUND - 60, "grad")
	S.stars = {}
	for i = 1, STAR_POOL do
		S.stars[i] = { node = tex(0, 0, 14, 14, "star", gui.PIVOT_CENTER), phase = 0 }
	end
	S.orb_halo = add_blend(tex(1250, 760, 380, 380, "glow", gui.PIVOT_CENTER))
	S.moon = tex(1250, 760, 104, 104, "moon", gui.PIVOT_CENTER)
	S.sun = tex(800, GROUND + 160, 190, 190, "circle", gui.PIVOT_CENTER, "ui")
	return S
end

-- Everything between the clouds and the fighters.
function M.create_front(S)
	-- city, far layer
	S.far = { b = {}, roof = {}, win = {} }
	for i = 1, scenery.LIMITS.far.buildings do
		S.far.b[i] = box(0, GROUND, 10, 10)
		S.far.roof[i] = box(0, GROUND, 10, 10)
	end
	for i = 1, scenery.LIMITS.far.windows do S.far.win[i] = box(0, GROUND, 9, 12) end
	S.haze_far = tex(0, GROUND - 10, W, 330, "grad")

	-- city, mid layer
	S.mid = { b = {}, roof = {}, win = {} }
	for i = 1, scenery.LIMITS.mid.buildings do
		S.mid.b[i] = box(0, GROUND, 10, 10)
		S.mid.roof[i] = box(0, GROUND, 10, 10)
	end
	for i = 1, scenery.LIMITS.mid.windows do S.mid.win[i] = box(0, GROUND, 13, 17) end

	-- sea
	S.sea = box(0, GROUND, W, 120)
	S.sea_shade = tex(0, GROUND, W, 120, "grad")
	gui.set_rotation(S.sea_shade, vmath.vector3(0, 0, 180))
	gui.set_pivot(S.sea_shade, gui.PIVOT_NE)
	S.glare = add_blend(tex(800, GROUND + 60, 150, 120, "glow", gui.PIVOT_CENTER))
	S.waves = {}
	for i = 1, WAVE_POOL do
		S.waves[i] = { node = tex(0, 0, 260, 26, "wave", gui.PIVOT_CENTER), x = 0, y = 0, speed = 0 }
	end

	-- hedge and near haze
	S.hedge = {}
	for i = 1, 4 do S.hedge[i] = tex((i - 1) * 400, GROUND - 6, 400, 112, "hedge") end
	S.haze_near = tex(0, GROUND - 6, W, 190, "grad")

	-- indoor wall with a window
	S.wall = {}
	for row = 1, WALL_ROWS do
		for col = 1, WALL_COLS do
			table.insert(S.wall, tex((col - 1) * WALL_TILE, GROUND + (row - 1) * WALL_TILE, WALL_TILE, WALL_TILE, "tiles"))
		end
	end
	S.wall_shade = tex(0, GROUND, W, H - GROUND, "grad")
	gui.set_rotation(S.wall_shade, vmath.vector3(0, 0, 180))
	gui.set_pivot(S.wall_shade, gui.PIVOT_NE)
	S.iwin = {}
	S.iwin.glass = box(0, 0, 276, 212, gui.PIVOT_CENTER)
	S.iwin.sky = tex(0, 0, 276, 212, "grad", gui.PIVOT_CENTER)
	S.iwin.moon = tex(0, 0, 40, 40, "moon", gui.PIVOT_CENTER)
	S.iwin.dots = {}
	for i = 1, DOT_POOL do S.iwin.dots[i] = box(0, 0, 7, 9, gui.PIVOT_CENTER) end
	S.iwin.frame = tex(0, 0, 300, 234, "window", gui.PIVOT_CENTER)
	S.iwin.glow = add_blend(tex(0, 0, 640, 520, "glow", gui.PIVOT_CENTER))
	S.ceiling = add_blend(tex(W * 0.5, H + 60, 1500, 560, "glow", gui.PIVOT_CENTER))

	-- street lamps: post, cone, head glow, light pool on the ground
	S.lamps = {}
	for i = 1, LAMP_POOL do
		local L = {}
		L.post = tex(0, GROUND - 4, 84, 350, "lamp", gui.PIVOT_S)
		L.cone = add_blend(tex(0, GROUND, 190, 300, "cone", gui.PIVOT_N))
		L.head = add_blend(tex(0, 0, 150, 150, "glow", gui.PIVOT_CENTER))
		L.pool = add_blend(tex(0, GROUND + 4, 340, 60, "glow", gui.PIVOT_CENTER))
		S.lamps[i] = L
	end

	-- ground
	S.ground = {}
	for i = 1, 4 do S.ground[i] = tex((i - 1) * 400, 0, 400, GROUND + 8, "ground") end
	S.baseboard = box(0, GROUND + 6, W, 28)
	S.curb = box(0, GROUND + 2, W, 10)
	S.grass = {}
	for i = 1, 4 do S.grass[i] = tex((i - 1) * 400, GROUND - 8, 400, 46, "grass") end

	-- ring-out edges: pond on the left, road on the right
	S.pond = box(0, 0, 100, GROUND + 4)
	S.pond_deep = tex(0, 0, 100, GROUND + 4, "grad")
	S.pond_wave = tex(50, GROUND - 6, 92, 22, "wave", gui.PIVOT_CENTER)
	S.pond_lip = box(0, GROUND + 2, 100, 4)
	S.road = box(W - 100, 0, 100, GROUND + 4)
	S.road_curb = box(W - 100, 0, 12, GROUND + 10)
	S.road_dash = {}
	for i = 1, 3 do S.road_dash[i] = box(W - 46, 18 + (i - 1) * 64, 8, 36) end
	return S
end

-- Screen-space overlay above the fighters, below the HUD.
function M.create_overlay(S)
	PARENT = nil
	S.vignette = tex(0, 0, W, H, "vignette")
	return S
end

local function apply_city(S, id, s)
	local layout = scenery.layout(id, W)
	local used = { far = { b = 0, w = 0 }, mid = { b = 0, w = 0 } }
	for _, layer in ipairs({ "far", "mid" }) do
		show_all(S[layer].b, false)
		show_all(S[layer].roof, false)
		show_all(S[layer].win, false)
	end
	-- the layout overshoots the screen edges; clip so nothing leaks into letterbox bars
	for _, b in ipairs(layout.buildings) do
		local P = S[b.layer]
		local u = used[b.layer]
		u.b = u.b + 1
		local color = v4(s[b.layer])
		local n = P.b[u.b]
		local x0, x1 = math.max(0, b.x), math.min(W, b.x + b.w)
		show(n, x1 > x0)
		gui.set_position(n, vmath.vector3(x0, GROUND - 4, 0))
		gui.set_size(n, vmath.vector3(math.max(0, x1 - x0), b.h + 4, 0))
		gui.set_color(n, color)
		local roof = P.roof[u.b]
		local roof_x = b.roof == "antenna" and b.x + b.w * 0.68 or b.x + b.w * 0.22
		if roof_x < 0 or roof_x + b.w * 0.42 > W then
			-- roof would cross the screen edge: skip it
		elseif b.roof == "antenna" then
			show(roof, true)
			gui.set_position(roof, vmath.vector3(b.x + b.w * 0.68, GROUND + b.h, 0))
			gui.set_size(roof, vmath.vector3(4, 46, 0))
			gui.set_color(roof, color)
		elseif b.roof == "step" then
			show(roof, true)
			gui.set_position(roof, vmath.vector3(b.x + b.w * 0.22, GROUND + b.h, 0))
			gui.set_size(roof, vmath.vector3(b.w * 0.42, 22, 0))
			gui.set_color(roof, color)
		end
	end
	for _, w in ipairs(layout.windows) do
		local P = S[w.layer]
		local u = used[w.layer]
		u.w = u.w + 1
		local n = P.win[u.w]
		show(n, w.x >= 0 and w.x + w.w <= W)
		gui.set_position(n, vmath.vector3(w.x, GROUND + w.y, 0))
		gui.set_size(n, vmath.vector3(w.w, w.h, 0))
		local k = (w.layer == "far" and 0.55 or 0.85) * w.tone
		gui.set_color(n, mix(s[w.layer], s.win, k))
	end
	gui.set_color(S.haze_far, v4(s.haze, 0.78))
end

local function apply_indoor(S, s)
	local frame = s.style == "kitchen" and "tiles" or "panel"
	for _, n in ipairs(S.wall) do
		show(n, true)
		gui.play_flipbook(n, frame)
		gui.set_color(n, v4(s.wall))
	end
	show(S.wall_shade, true)
	gui.set_color(S.wall_shade, vmath.vector4(0, 0, 0, 0.58))
	local x = (s.windows and s.windows[1]) or 800
	local y = GROUND + 420
	local I = S.iwin
	for _, n in ipairs({ I.glass, I.sky, I.moon, I.frame, I.glow }) do
		show(n, true)
		gui.set_position(n, vmath.vector3(x, y, 0))
	end
	gui.set_color(I.glass, v4(s.sky_top))
	gui.set_color(I.sky, v4(s.sky_low, 0.9))
	gui.set_position(I.moon, vmath.vector3(x + 70, y + 52, 0))
	gui.set_color(I.frame, v4(s.frame))
	gui.set_color(I.glow, v4(s.sky_low, 0.22))
	for i, n in ipairs(I.dots) do
		show(n, true)
		local col = (i - 1) % 6
		local row = math.floor((i - 1) / 6)
		gui.set_position(n, vmath.vector3(x - 112 + col * 40 + row * 14, y - 70 + row * 26 + (col % 2) * 10, 0))
		gui.set_color(n, v4(s.win, 0.55 + (i % 3) * 0.15))
	end
	show(S.ceiling, true)
	gui.set_color(S.ceiling, v4(s.light, 0.3))
	show(S.baseboard, true)
	gui.set_color(S.baseboard, v4(s.base))
end

local function apply_sea(S, s)
	local top = GROUND + 120
	show(S.sea, true)
	show(S.sea_shade, true)
	show(S.glare, true)
	gui.set_color(S.sea, v4(s.sea))
	gui.set_color(S.sea_shade, v4(s.haze, 0.55))
	gui.set_color(S.glare, v4(s.sun, 0.55))
	gui.set_position(S.glare, vmath.vector3(800, GROUND + 70, 0))
	gui.set_size(S.glare, vmath.vector3(170, 150, 0))
	for i, w in ipairs(S.waves) do
		show(w.node, true)
		w.x = (i - 1) * 290 + (i % 2) * 120
		w.y = GROUND + 18 + ((i - 1) % 3) * 32
		w.speed = 10 + (i % 3) * 6
		gui.set_color(w.node, v4(s.sun, 0.42))
		gui.set_position(w.node, vmath.vector3(w.x, w.y, 0))
	end
	show(S.sun, true)
	gui.set_position(S.sun, vmath.vector3(800, top + 70, 0))
	gui.set_color(S.sun, v4(s.sun))
	show(S.orb_halo, true)
	gui.set_position(S.orb_halo, vmath.vector3(800, top + 70, 0))
	gui.set_size(S.orb_halo, vmath.vector3(760, 520, 0))
	gui.set_color(S.orb_halo, v4(s.sun, 0.45))
end

local function apply_lamps(S, s)
	for i, L in ipairs(S.lamps) do
		local x = s.lamps and s.lamps[i]
		local on = x ~= nil
		show_all({ L.post, L.cone, L.head, L.pool }, on)
		if on then
			L.x = x
			gui.set_position(L.post, vmath.vector3(x, GROUND - 4, 0))
			gui.set_color(L.post, scale(s.mid or s.hedge, 1.25))
			local hx, hy = x + 17, GROUND + 316
			gui.set_position(L.cone, vmath.vector3(hx, hy, 0))
			gui.set_color(L.cone, v4(s.light, 0.16))
			gui.set_position(L.head, vmath.vector3(hx, hy, 0))
			gui.set_color(L.head, v4(s.light, 0.75))
			gui.set_position(L.pool, vmath.vector3(hx, GROUND + 8, 0))
			gui.set_color(L.pool, v4(s.light, 0.3))
		end
	end
end

function M.apply(S, id, arena)
	local s = arena.scene
	S.style = s.style
	S.scene = s
	local outdoor = s.style == "city" or s.style == "sea"
	local city = s.style == "city"
	local sea = s.style == "sea"
	local indoor = not outdoor

	-- sky
	show(S.sky_glow, outdoor)
	gui.set_color(S.sky_glow, v4(s.sky_low))
	local stars = (outdoor and s.stars) or 0
	local list = scenery.stars(id, STAR_POOL, W, GROUND + 380, H - 30)
	for i, st in ipairs(S.stars) do
		local p = list[i]
		local on = i <= stars
		show(st.node, on)
		if on then
			st.phase = p.phase
			st.alpha = 0.35 + (p.size - 8) / 24
			gui.set_position(st.node, vmath.vector3(p.x, p.y, 0))
			gui.set_size(st.node, vmath.vector3(p.size, p.size, 0))
		end
	end
	show(S.moon, city and s.moon)
	show(S.orb_halo, city and s.moon)
	show(S.sun, false)
	if city and s.moon then
		gui.set_position(S.orb_halo, vmath.vector3(1250, 760, 0))
		gui.set_size(S.orb_halo, vmath.vector3(380, 380, 0))
		gui.set_color(S.orb_halo, mix(s.sky_low, { 1, 1, 1 }, 0.4, 0.28))
		gui.set_color(S.moon, vmath.vector4(1, 0.98, 0.9, 1))
	end

	-- city
	if city then
		apply_city(S, id, s)
	else
		for _, layer in ipairs({ "far", "mid" }) do
			show_all(S[layer].b, false)
			show_all(S[layer].roof, false)
			show_all(S[layer].win, false)
		end
	end
	show(S.haze_far, city)

	-- sea
	if sea then
		apply_sea(S, s)
	else
		show_all({ S.sea, S.sea_shade, S.glare }, false)
		for _, w in ipairs(S.waves) do show(w.node, false) end
	end

	-- hedge and haze
	if city then
		for i, n in ipairs(S.hedge) do
			show(n, s.hedge ~= nil)
			gui.set_position(n, vmath.vector3((i - 1) * 400, GROUND - 6, 0))
			gui.set_size(n, vmath.vector3(400, 112, 0))
			gui.set_color(n, v4(s.hedge or s.mid))
		end
	else
		show_all(S.hedge, false)
	end
	show(S.haze_near, outdoor)
	gui.set_color(S.haze_near, v4(s.haze or s.sky_low, sea and 0.35 or 0.6))

	-- indoor
	if indoor then
		apply_indoor(S, s)
	else
		show_all(S.wall, false)
		show_all({ S.wall_shade, S.iwin.glass, S.iwin.sky, S.iwin.moon, S.iwin.frame, S.iwin.glow, S.ceiling, S.baseboard }, false)
		show_all(S.iwin.dots, false)
	end

	apply_lamps(S, outdoor and s or {})

	-- ground
	for _, n in ipairs(S.ground) do
		gui.play_flipbook(n, indoor and "planks" or "ground")
		gui.set_color(n, v4(s.floor))
	end
	for _, n in ipairs(S.grass) do
		show(n, s.grass ~= nil)
		if s.grass then gui.set_color(n, v4(s.grass)) end
	end
	show(S.curb, city and not s.grass)
	gui.set_color(S.curb, scale(s.floor, 1.45))

	-- edges
	local water = sea and s.sea or { 0.14, 0.34, 0.55 }
	gui.set_color(S.pond, v4(water))
	gui.set_color(S.pond_deep, vmath.vector4(0, 0, 0, 0.55))
	gui.set_color(S.pond_wave, vmath.vector4(1, 1, 1, 0.55))
	gui.set_color(S.pond_lip, mix(water, { 1, 1, 1 }, 0.5))
	gui.set_color(S.road, vmath.vector4(0.12, 0.12, 0.14, 1))
	gui.set_color(S.road_curb, vmath.vector4(0.55, 0.55, 0.58, 1))
	for _, n in ipairs(S.road_dash) do gui.set_color(n, vmath.vector4(0.92, 0.86, 0.55, 0.8)) end

	show(S.vignette, true)
	gui.set_color(S.vignette, vmath.vector4(1, 1, 1, indoor and 1 or 0.9))
	return S
end

function M.cloud_color(arena)
	local s = arena.scene
	if s.style == "sea" then return mix(s.sky_low, { 1, 0.9, 0.85 }, 0.35, 0.7) end
	return mix(s.sky_top, s.sky_low, 0.55, 0.55)
end

function M.update(S, dt)
	S.t = S.t + dt
	local t = S.t
	for _, st in ipairs(S.stars) do
		if st.alpha then
			local a = st.alpha * (0.6 + 0.4 * math.sin(t * 1.8 + st.phase))
			gui.set_color(st.node, vmath.vector4(1, 1, 0.95, a))
		end
	end
	if S.style == "sea" then
		for _, w in ipairs(S.waves) do
			w.x = w.x + w.speed * dt
			if w.x > W + 140 then w.x = -140 end
			gui.set_position(w.node, vmath.vector3(w.x, w.y + math.sin(t * 1.3 + w.x * 0.01) * 2, 0))
		end
		gui.set_size(S.glare, vmath.vector3(170 + math.sin(t * 0.9) * 14, 150, 0))
	end
	gui.set_position(S.pond_wave, vmath.vector3(50 + math.sin(t * 0.8) * 3, GROUND - 6 + math.sin(t * 1.6) * 1.5, 0))
	if S.scene and S.scene.lamps then
		for i, L in ipairs(S.lamps) do
			if L.x then
				local flick = 0.75 + 0.06 * math.sin(t * 7.3 + i * 2) + 0.04 * math.sin(t * 13.1 + i)
				gui.set_color(L.head, v4(S.scene.light, flick))
			end
		end
	end
end

return M
