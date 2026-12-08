-- tests/test_content.lua
local fighters = require("game.data.fighters_db")
local weapons = require("game.data.weapons_db")
local arenas = require("game.data.arenas_db")
local campaign = require("game.data.campaign_db")

local function count(t)
	local n = 0
	for _ in pairs(t) do n = n + 1 end
	return n
end

local function eq(a, b, msg)
	if a ~= b then error((msg or "eq") .. ": expected " .. tostring(b) .. ", got " .. tostring(a)) end
end

eq(count(fighters), 8, "fighters")
eq(count(weapons), 12, "weapons")
eq(count(arenas), 6, "arenas")
eq(#campaign.segments, 6, "segments")
eq(campaign.fights_per_segment, 5, "fights per segment")

for _, seg in ipairs(campaign.segments) do
	if not fighters[seg.fighter] then error("unknown fighter: " .. tostring(seg.fighter)) end
	if not arenas[seg.arena] then error("unknown arena: " .. tostring(seg.arena)) end
end

print("test_content: OK")
