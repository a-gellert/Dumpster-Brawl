-- Настройки игрока: звук, анимации, язык. Хранятся в прогрессе (progress.settings).
local audio = require("game.platform.audio")
local i18n = require("game.platform.i18n")
local motion = require("game.view.motion")

local M = {}

M.LANGS = { "en", "ru", "pt", "tr" }

function M.defaults()
	return { sound = true, motion = true, lang = nil }
end

function M.get(progress)
	if not progress then return M.defaults() end
	if type(progress.settings) ~= "table" then progress.settings = M.defaults() end
	local s = progress.settings
	if s.sound == nil then s.sound = true end
	if s.motion == nil then s.motion = true end
	return s
end

-- применить к подсистемам
function M.apply(progress)
	local s = M.get(progress)
	audio.set_enabled(s.sound)
	motion.set_reduced(not s.motion)
	if s.lang then i18n.set_language(s.lang) end
	return s
end

function M.next_lang(progress)
	local s = M.get(progress)
	local cur = s.lang or i18n.get_language()
	local idx = 1
	for i, code in ipairs(M.LANGS) do if code == cur then idx = i end end
	s.lang = M.LANGS[idx % #M.LANGS + 1]
	i18n.set_language(s.lang)
	return s.lang
end

return M
