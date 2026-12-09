-- game/core/scenery.lua
-- Layout of the background city: buildings and lit windows for two depth layers.
-- Pure Lua, no Defold API; deterministic for a given seed.
local rng = require("game.core.rng")

local M = {}

-- Node pools per layer in game/view/scene.lua.
M.LIMITS = {
	far = { buildings = 16, windows = 90 },
	mid = { buildings = 10, windows = 70 },
}

-- Layer settings: building width/height ranges, window cell and lit share.
local LAYERS = {
	far = { w = { 110, 190 }, h = { 230, 430 }, gap = { -18, 10 }, cell = { 20, 26 }, win = { 9, 12 }, lit = 0.16 },
	mid = { w = { 150, 250 }, h = { 120, 260 }, gap = { 30, 130 }, cell = { 30, 36 }, win = { 13, 17 }, lit = 0.24 },
}

local function hash(id)
	local h = 7
	for i = 1, #id do
		h = (h * 31 + id:byte(i)) % 2147483646
	end
	return h + 1
end

-- Returns { buildings = { {layer, x, w, h, roof} }, windows = { {layer, x, y, w, h, tone} } }.
-- x/y are relative to the ground line; width is the arena width.
function M.layout(id, width)
	local r = rng.new(hash(id or "park"))
	local out = { buildings = {}, windows = {} }
	for _, layer in ipairs({ "far", "mid" }) do
		local L = LAYERS[layer]
		local lim = M.LIMITS[layer]
		local nb, nw = 0, 0
		local x = -40 + rng.range(r, 0, 60)
		while x < width + 20 and nb < lim.buildings do
			nb = nb + 1
			local w = math.floor(rng.range(r, L.w[1], L.w[2]))
			local h = math.floor(rng.range(r, L.h[1], L.h[2]))
			local roof = rng.pick(r, { "flat", "flat", "antenna", "step" })
			table.insert(out.buildings, { layer = layer, x = x, w = w, h = h, roof = roof })
			local cols = math.max(1, math.floor((w - 16) / L.cell[1]))
			local rows = math.max(1, math.floor((h - 30) / L.cell[2]))
			local ox = x + (w - cols * L.cell[1]) * 0.5 + (L.cell[1] - L.win[1]) * 0.5
			for row = 1, rows do
				for col = 1, cols do
					if nw < lim.windows and rng.chance(r, L.lit) then
						nw = nw + 1
						table.insert(out.windows, {
							layer = layer,
							x = ox + (col - 1) * L.cell[1],
							y = h - 22 - row * L.cell[2] + (L.cell[2] - L.win[2]),
							w = L.win[1], h = L.win[2],
							tone = rng.range(r, 0.55, 1.0),
						})
					end
				end
			end
			x = x + w + rng.range(r, L.gap[1], L.gap[2])
		end
	end
	return out
end

-- Star positions in the upper sky, relative to the screen.
function M.stars(id, count, width, y0, y1)
	local r = rng.new(hash((id or "park") .. "*"))
	local list = {}
	for i = 1, count do
		list[i] = {
			x = rng.range(r, 10, width - 10),
			y = rng.range(r, y0, y1),
			size = rng.range(r, 8, 20),
			phase = rng.range(r, 0, 6.28),
		}
	end
	return list
end

return M
