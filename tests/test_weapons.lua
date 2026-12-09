-- tests/test_weapons.lua
local weapons = require("game.core.weapons")
local rng = require("game.core.rng")
local T = require("game.data.tuning")

local function eq(a, b, msg)
	if a ~= b then error((msg or "eq") .. ": expected " .. tostring(b) .. ", got " .. tostring(a)) end
end

local f = {}
local w = weapons.equip(f, "bottle")
if not w then error("equip bottle") end
eq(f.weapon, "bottle", "weapon id")
eq(f.weapon_hits, 3, "durability")

local st = weapons.stats(f, T)
eq(st.damage, 12, "bottle damage")
eq(st.range, 190, "bottle range")

weapons.consume(f)
weapons.consume(f)
eq(f.weapon, "bottle", "still bottle after 2 hits")
weapons.consume(f)
eq(f.weapon, nil, "bottle broke")

local bare = weapons.stats(f, T)
eq(bare.damage, T.attack.damage, "fist damage")
eq(bare.range, T.attack.range, "fist range")

local r = rng.new(42)
if #weapons.ids ~= 12 then error("expected 12 weapons, got " .. #weapons.ids) end
for i = 1, 40 do
	local id = weapons.random_id(r)
	if not weapons.get(id) then error("random weapon is unknown: " .. tostring(id)) end
end

-- every weapon names a hit sound material, and the generated sound component exists
local function exists(p)
	local h = io.open(p, "rb")
	if h then h:close() return true end
	return false
end
for _, id in ipairs(weapons.ids) do
	local sfx = weapons.get(id).sfx
	if not sfx then error(id .. ": no sfx material") end
	if not exists("assets/sfx/hit_" .. sfx .. ".sound") then error(id .. ": missing assets/sfx/hit_" .. sfx .. ".sound") end
end
for _, name in ipairs({ "punch1", "punch2", "punch3", "heavy", "ko", "whoosh", "jump", "land", "knock", "break",
	"splash", "pickup", "weapon_break", "tired", "stun", "click", "coin", "bell", "win", "lose" }) do
	if not exists("assets/sfx/" .. name .. ".sound") then error("missing sound " .. name) end
end

print("test_weapons: OK")
