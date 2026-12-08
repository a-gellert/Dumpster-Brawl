-- Обёртка Poki SDK. Единственное место, где игра зовёт площадку.
-- Правила (JS_Projects/Knowledge/knowledge/publishing/poki.md):
--   * gameplay_start — на первом вводе в бою и при возврате в игру, без дублей;
--   * gameplay_stop — результат/драфт/хаб/пауза/реклама, без дублей;
--   * commercial_break — только на переходе «хаб → следующий бой»;
--   * rewarded_break — по явной кнопке с иконкой видео;
--   * своих таймеров частоты рекламы нет — решает SDK.
-- Вне HTML5 и без SDK все вызовы безопасны: rewarded отвечает true через 0.3 с.

local M = {}

M.is_html5 = (html5 ~= nil)
M.has_sdk = (poki_sdk ~= nil)
M.is_gameplay_active = false
M.paused = false
M.on_pause = nil

local function sdk_call(name, ...)
	if not M.has_sdk or type(poki_sdk[name]) ~= "function" then return false end
	local ok = pcall(poki_sdk[name], ...)
	return ok
end

function M.init()
	M.is_gameplay_active = false
	M.paused = false
	if M.has_sdk and type(poki_sdk.set_debug) == "function" and sys and sys.get_config_int then
		if sys.get_config_int("duel.poki_debug", 0) == 1 then pcall(poki_sdk.set_debug, true) end
	end
end

function M.is_active()
	return M.is_gameplay_active
end

function M.gameplay_start()
	if not M.has_sdk or M.is_gameplay_active then return end
	M.is_gameplay_active = true
	sdk_call("gameplay_start")
end

function M.gameplay_stop()
	if not M.has_sdk or not M.is_gameplay_active then return end
	M.is_gameplay_active = false
	sdk_call("gameplay_stop")
end

function M.set_pause_handler(fn)
	M.on_pause = fn
end

local function set_paused(value)
	M.paused = value and true or false
	if M.on_pause then M.on_pause(M.paused) end
end

-- Межстраничная реклама. on_done(ok) вызывается ровно один раз.
function M.commercial_break(on_done)
	local finished = false
	local function finish(ok)
		if finished then return end
		finished = true
		set_paused(false)
		if on_done then on_done(ok) end
	end

	if not M.has_sdk or type(poki_sdk.commercial_break) ~= "function" then
		-- Вне Poki не показываем ничего, но не ломаем переход.
		if timer and timer.delay then
			timer.delay(0.05, false, function() finish(true) end)
		else
			finish(true)
		end
		return
	end

	M.gameplay_stop()
	set_paused(true)
	local ok = pcall(poki_sdk.commercial_break, function(_, status)
		local success = poki_sdk.COMMERCIAL_BREAK_SUCCESS
		local start = poki_sdk.COMMERCIAL_BREAK_START
		if status == success then
			finish(true)
		elseif status ~= start then
			finish(false)
		end
	end)
	if not ok then finish(false) end
end

-- Rewarded-ролик. on_result(true|false) вызывается ровно один раз.
-- Вне Poki — успех через 0.3 с, чтобы UI-поток оставался тем же.
function M.rewarded_break(on_result)
	local finished = false
	local function finish(ok)
		if finished then return end
		finished = true
		set_paused(false)
		if on_result then on_result(ok) end
	end

	if not M.has_sdk or type(poki_sdk.rewarded_break) ~= "function" then
		if timer and timer.delay then
			timer.delay(0.3, false, function() finish(true) end)
		else
			finish(true)
		end
		return
	end

	M.gameplay_stop()
	set_paused(true)
	local ok = pcall(poki_sdk.rewarded_break, function(_, status)
		if status == poki_sdk.REWARDED_BREAK_SUCCESS then
			finish(true)
		elseif status == poki_sdk.REWARDED_BREAK_ERROR then
			finish(false)
		end
		-- START игнорируем: ждём финальный статус.
	end)
	if not ok then finish(false) end
end

return M
