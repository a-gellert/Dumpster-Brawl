-- tests/test_meta.lua
local progress = require("game.meta.progress")
local economy = require("game.meta.economy")

local function eq(a, b, msg)
	if a ~= b then error((msg or "eq") .. ": expected " .. tostring(b) .. ", got " .. tostring(a)) end
end

local p = progress.new()
eq(p.coins, 0, "start coins")
eq(p.hp_level, 0, "start hp")
eq(progress.max_hp(p), 100, "base hp")

p.coins = 1000
local cost = economy.hp_cost(p.hp_level)
eq(cost, 100, "first hp cost")
if not economy.buy_hp(p) then error("buy hp") end
eq(p.hp_level, 1, "hp level")
eq(p.coins, 900, "coins after hp")
eq(progress.max_hp(p), 110, "hp after upgrade")
eq(economy.hp_cost(p.hp_level), 200, "next hp cost")

if not economy.buy_skin(p, "blue") then error("buy blue") end
eq(p.coins, 750, "coins after skin")
if not p.skins.blue then error("blue not owned") end
if economy.can_buy_skin(p, "blue") then error("owned skin buyable") end
if not economy.ensure_owned(p, "blue") then error("select blue") end
eq(p.skin, "blue", "selected skin")

print("test_meta: OK")
