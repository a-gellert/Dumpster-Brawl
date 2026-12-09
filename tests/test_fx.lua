-- tests/test_fx.lua
-- Runs game/view/fx.lua against a minimal gui/vmath stub: every call path must
-- execute, pools must not grow, and the shake must settle back to zero.
local function vec(x, y, z, w) return { x = x or 0, y = y or 0, z = z or 0, w = w or 0 } end

local created, enabled = 0, {}
local function new_node()
	created = created + 1
	return { id = created }
end

local saved_gui, saved_vmath = rawget(_G, "gui"), rawget(_G, "vmath")
_G.vmath = { vector3 = vec, vector4 = vec }
_G.gui = setmetatable({
	PIVOT_CENTER = 0, PIVOT_SW = 1, BLEND_ADD = 2,
	new_box_node = new_node,
	new_text_node = new_node,
	set_enabled = function(n, on) enabled[n] = on end,
}, { __index = function() return function() end end })

package.loaded["game.view.fx"] = nil
local fx = require("game.view.fx")

local function check(cond, msg)
	if not cond then error(msg) end
end

local F = fx.create({ parent = new_node(), width = 1600, height = 900, ground = 200 })
local base = created
local fighter = { x = 600, y = 200, scale = 1, spinning = true, tip_x = 650, tip_y = 330,
	head_x = 600, head_y = 360, toppled = 1, hp = 50, exhausted = 0.5 }

for frame = 1, 120 do
	if frame % 10 == 1 then fx.hit(F, 700, 320, 1, 1.3, 12) end
	if frame == 30 then fx.dust(F, 600, 200, 6, 1.1) end
	if frame == 40 then fx.splash(F, 50, 200, vmath.vector4(0.6, 0.8, 1, 1)) end
	if frame == 60 then fx.ko(F, 720, 330, -1) end
	fighter.tip_x = 650 + math.cos(frame * 0.4) * 60
	fighter.tip_y = 330 + math.sin(frame * 0.4) * 60
	fx.fighter(F, 1, fighter)
	fx.fighter(F, 2, fighter)
	fx.update(F, 1 / 60, 1 / 60)
end
check(created == base, "fx must reuse pooled nodes, no new nodes after create")
check(#F.live <= 120, "live list stays bounded")

fighter.spinning, fighter.toppled, fighter.exhausted = false, 0, 0
local off
for _ = 1, 180 do
	fx.fighter(F, 1, fighter)
	off = fx.update(F, 1 / 60, 1 / 60)
end
check(off.x == 0 and off.y == 0, "shake settles to zero")
check(#F.live == 0, "all particles finished")

fx.hit(F, 700, 320, -1, 0.6, 5)
fx.clear(F)
check(#F.live == 0 and F.trauma == 0, "clear resets effects")

_G.gui, _G.vmath = saved_gui, saved_vmath
package.loaded["game.view.fx"] = nil
