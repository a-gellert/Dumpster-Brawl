-- Локализация MVP: en / ru / pt / tr. Ключи плоские, подстановка {name}.
-- Язык: отладочный duel.lang -> URL-параметр Poki lang -> язык системы -> en.
-- Отсутствующий ключ не роняет игру: fallback на en, затем сам ключ.

local M = {}

M.LANGS = { "en", "ru", "pt", "tr", "es", "de", "fr", "it", "pl", "id" }

local locales = {
	en = require("game.data.locales.en"),
	ru = require("game.data.locales.ru"),
	pt = require("game.data.locales.pt"),
	tr = require("game.data.locales.tr"),
	es = require("game.data.locales.es"),
	de = require("game.data.locales.de"),
	fr = require("game.data.locales.fr"),
	it = require("game.data.locales.it"),
	pl = require("game.data.locales.pl"),
	id = require("game.data.locales.id"),
}

local current = "en"

local function normalize(code)
	if type(code) ~= "string" then return nil end
	code = code:lower():gsub("_", "-")
	local short = code:match("^([a-z][a-z])")
	if short and locales[short] then return short end
	return nil
end

local function fill(s, params)
	if not params then return s end
	for k, v in pairs(params) do
		s = s:gsub("{" .. tostring(k) .. "}", tostring(v))
	end
	return s
end

function M.set_language(code)
	current = normalize(code) or "en"
	return current
end

function M.get_language()
	return current
end

function M.detect_language()
	local code = nil

	-- Отладочный/тестовый override: --config=duel.lang=ru
	if not code and sys and type(sys.get_config_string) == "function" then
		local ok, v = pcall(sys.get_config_string, "duel.lang", "")
		if ok and v and v ~= "" then code = v end
	end

	-- Poki сообщает язык через URL-параметр.
	if not code and poki_sdk and type(poki_sdk.get_url_param) == "function" then
		local ok, v = pcall(poki_sdk.get_url_param, "lang")
		if ok and v and v ~= "" then code = v end
	end

	-- Язык системы.
	if not code and sys and type(sys.get_sys_info) == "function" then
		local ok, info = pcall(sys.get_sys_info)
		if ok and type(info) == "table" then code = info.language end
		if not code then code = info and info.language end
	end

	return M.set_language(code or "en")
end

function M.t(key, params)
	local k = tostring(key)
	local s = locales[current] and locales[current][k]
	if s == nil then s = locales.en[k] end
	if s == nil then return k end
	return fill(s, params)
end

-- Для тестов паритета ключей.
function M.table(code)
	return locales[normalize(code) or "en"]
end

return M
