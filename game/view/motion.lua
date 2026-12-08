-- game/view/motion.lua
-- Заглушка настроек движения: позже сюда переедет reduced motion.
local M = {}

M.reduced = false

function M.set_reduced(on)
	M.reduced = on and true or false
end

function M.is_reduced()
	return M.reduced
end

return M
