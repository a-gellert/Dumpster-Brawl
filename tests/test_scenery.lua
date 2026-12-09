-- tests/test_scenery.lua
local scenery = require("game.core.scenery")
local arenas = require("game.data.arenas_db")

local function check(cond, msg)
	if not cond then error(msg) end
end

local a = scenery.layout("park", 1600)
local b = scenery.layout("park", 1600)
check(#a.buildings == #b.buildings and #a.windows == #b.windows, "layout is deterministic")
check(a.windows[1] and a.windows[1].x == b.windows[1].x, "same window positions for the same seed")

for id in pairs(arenas) do
	local l = scenery.layout(id, 1600)
	check(#l.buildings > 0, id .. ": has buildings")
	local nb, nw = { far = 0, mid = 0 }, { far = 0, mid = 0 }
	for _, bld in ipairs(l.buildings) do nb[bld.layer] = nb[bld.layer] + 1 end
	for _, w in ipairs(l.windows) do nw[w.layer] = nw[w.layer] + 1 end
	for _, layer in ipairs({ "far", "mid" }) do
		check(nb[layer] <= scenery.LIMITS[layer].buildings, id .. ": " .. layer .. " building pool limit")
		check(nw[layer] <= scenery.LIMITS[layer].windows, id .. ": " .. layer .. " window pool limit")
	end
	local covered = 0
	for _, bld in ipairs(l.buildings) do
		if bld.layer == "far" then covered = math.max(covered, bld.x + bld.w) end
	end
	check(covered >= 1600, id .. ": far skyline covers the screen width")
	for _, w in ipairs(l.windows) do
		check(w.y >= 0 and w.y + w.h <= 440, id .. ": window inside building height range")
	end
	local s = arenas[id].scene
	check(type(s) == "table" and s.style, id .. ": arena has scene palette")
end

local s1 = scenery.stars("park", 20, 1600, 500, 880)
check(#s1 == 20, "star count")
for _, s in ipairs(s1) do
	check(s.y >= 500 and s.y <= 880, "star inside band")
end
