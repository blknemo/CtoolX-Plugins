<template>
    <!-- 全部使用宿主共享组件(Align/Card/Button/Input/Textarea/Select/Exception),
         与其他插件保持同一套视觉语言; 自定义 CSS 一行不写 -->
    <Align direction="vertical">
        <Card :title="$t('httpClient_import')">
            <template #extra>
                <Align>
                    <Button size="small" @click="importFromClipboard">{{ $t('httpClient_import_clipboard') }}</Button>
                    <Button size="small" type="primary" @click="parseImport">{{ $t('httpClient_import_parse') }}</Button>
                </Align>
            </template>
            <Textarea v-model="importText" :height="100" :placeholder="$t('httpClient_import_placeholder')"/>
        </Card>

        <div v-row="`100px-1-auto`">
            <Select :options="METHODS" v-model="method"/>
            <Input v-model="url" :placeholder="$t('httpClient_url_placeholder')" @keyup.enter="sendRequest"/>
            <Button
                type="primary"
                :loading="loading"
                :disabled="loading"
                :text="loading ? $t('httpClient_sending') : $t('httpClient_send')"
                @click="sendRequest"
            />
        </div>

        <!-- 导出：与「粘贴导入」对称的闭环另一半——调试完把最终请求原样交给同事/issue -->
        <Align>
            <Button size="small" type="dotted" :text="$t('httpClient_export_curl')" @click="exportCurl"/>
            <Button size="small" type="dotted" :text="$t('httpClient_export_fetch')" @click="exportFetch"/>
        </Align>

        <Card :title="$t('httpClient_replace_host')">
            <template #extra>
                <Align>
                    <span style="font-size: 12px; opacity: .65">{{ $t('httpClient_replace_hint') }}</span>
                    <Button size="small" @click="replaceHost">{{ $t('httpClient_replace_btn') }}</Button>
                </Align>
            </template>
            <Input v-model="localPrefix" :placeholder="$t('httpClient_replace_prefix_placeholder')"/>
        </Card>

        <Card :title="$t('httpClient_headers')">
            <template #extra>
                <Align>
                    <Button size="small" @click="headerRows.push({key: '', value: ''})">{{ $t('httpClient_headers_add') }}</Button>
                </Align>
            </template>
            <Align direction="vertical">
                <div v-for="(row, index) in headerRows" :key="index" v-row="`1-1-40px`">
                    <Input v-model="row.key" :placeholder="$t('httpClient_header_key')"/>
                    <Input v-model="row.value" :placeholder="$t('httpClient_header_value')"/>
                    <Button size="small" type="dotted" text="×" @click="headerRows.splice(index, 1)"/>
                </div>
            </Align>
        </Card>

        <Card :title="$t('httpClient_body')">
            <template #extra>
                <Select size="small" :options="bodyTypeOptions" v-model="bodyType"/>
            </template>
            <Textarea
                v-if="bodyType !== 'none'"
                v-model="body"
                :height="120"
                :placeholder="bodyType === 'form' ? $t('httpClient_body_form_hint') : ''"
            />
        </Card>

        <Exception v-if="errorInfo" :content="errorInfo"/>
        <span v-for="(w, i) in warnings" :key="i" style="font-size: 12px; color: #e67e22">{{ w }}</span>

        <Card :title="$t('httpClient_response')">
            <template #extra>
                <Align>
                    <span
                        v-if="response"
                        :style="{color: responseColor, fontWeight: 600, fontSize: '12px'}"
                    >{{ response.status }} {{ response.statusText }} · {{ response.elapsedMs ?? 0 }}ms · {{ formatSize(response.body) }}</span>
                    <Button v-if="response" size="small" @click="showRespHeaders = !showRespHeaders">{{ $t('httpClient_response_headers') }}</Button>
                    <Button v-if="response" size="small" @click="copyResponse">{{ $t('httpClient_copy') }}</Button>
                </Align>
            </template>
            <Align direction="vertical">
                <span v-if="response && response.truncated" style="color: #ed4014; font-size: 12px">{{ $t('httpClient_truncated') }}</span>
                <Textarea v-if="response" :model-value="prettyBody" :height="240"/>
                <Textarea v-if="response && showRespHeaders" :model-value="respHeadersText" :height="130"/>
                <span v-if="!response && !loading" style="font-size: 12px; opacity: .5">{{ $t('httpClient_response_empty') }}</span>
            </Align>
        </Card>

        <!-- 会话内最近请求历史：调试的核心动作是「发一次 → 改个参数 → 再发」，
             点击任意一条即把当时的完整请求状态回填到表单。仅存内存，刷新即清空。 -->
        <Card :title="$t('httpClient_history')">
            <template #extra>
                <Button v-if="history.length" size="small" type="dotted" :text="$t('httpClient_history_clear')" @click="clearHistory"/>
            </template>
            <span v-if="!history.length" style="font-size: 12px; opacity: .5">{{ $t('httpClient_history_empty') }}</span>
            <Align v-else direction="vertical">
                <div
                    v-for="(item, index) in history"
                    :key="index"
                    v-row="`60px-1-auto`"
                    style="cursor: pointer; align-items: center"
                    :title="$t('httpClient_history_restore_tip')"
                    @click="restoreHistory(index)"
                >
                    <span style="font-weight: 600; font-size: 12px">{{ item.method }}</span>
                    <span style="font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ item.url }}</span>
                    <span :style="{fontSize: '12px', color: item.ok ? '#1abc9c' : '#e67e22'}">{{ item.label }}</span>
                </div>
            </Align>
        </Card>
    </Align>
</template>

<script setup lang="ts">
/**
 * API 请求测试器（http-client 插件）
 *
 * 定位：一次构建并发一个请求、查看响应；历史持久化到插件 storage（刷新可恢复上次现场）。
 * 要同时测多个接口，直接开多个扩展页面——每个页面是独立 iframe，状态天然隔离。
 *
 * 请求由宿主代发（$ctool.proxyFetch）：沙箱插件是不透明源，自身发不了任意跨域请求；
 * 宿主按「用户是否在设置页授权过该站点」决定放行或拒绝。
 *
 * 四大功能：
 *   1. 粘贴导入：解析 Chrome DevTools「复制为 fetch」/「复制为 cURL (bash)」的输出，
 *      解析结果只填表单、不自动发送——抓包请求里常有写操作，自动发太危险，
 *      让用户改完 URL 再点「发送」正好贴合「抓包 → 改本地地址 → 复现」的工作流；
 *   2. 只换 host：把 URL 的协议/主机/端口整体替换为本地前缀，路径与查询参数原样保留，
 *      Headers 与 Body 一律不动——这是「线上请求复现到本地」场景的核心操作；
 *   3. 导出 cURL/fetch：与导入对称的闭环另一半——调试完把最终请求一键导出成
 *      cURL 或 fetch 片段，方便贴进 issue、群聊、交给后端复现；
 *   4. 历史持久化：最近 10 条请求快照存入插件 storage（刷新/重启不丢），
 *      打开页面时自动把最近一次请求静默填回表单——「上次调到一半」的现场原样恢复，
 *      点击历史条目回填——「发一次 → 改个参数 → 再发」是调试的核心动作。
 */
import {ref, computed} from "vue";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] as const;
const BODY_TYPES = [
    {value: "none", label: "httpClient_body_none"},
    {value: "json", label: "httpClient_body_json"},
    {value: "raw", label: "httpClient_body_raw"},
    {value: "form", label: "httpClient_body_form"},
] as const;

/** script 里使用全局 $t 垫片（window.$t 由沙箱 compat 层在模块加载阶段注入） */
const t = (key: string, values?: any[]) => (window as any).$t ? (window as any).$t(key, values) : key;
/** 沙箱宿主桥 */
const bridge = () => (window as any).$ctool;

const method = ref<string>("GET");
const url = ref("");
const headerRows = ref<{key: string; value: string}[]>([{key: "", value: ""}]);
const bodyType = ref<string>("none");
const body = ref("");
const localPrefix = ref("");
const importText = ref("");
const showImport = ref(false);
const showHeaders = ref(false);
const showBody = ref(false);
const showRespHeaders = ref(false);
const loading = ref(false);
const response = ref<any>(null);
const errorInfo = ref("");
const warnings = ref<string[]>([]);

/** 请求历史：{method,url,headerRows,bodyType,body,label,ok}，上限 10 条，持久化到插件 storage */
const HISTORY_LIMIT = 10;
const history = ref<{
    method: string;
    url: string;
    headerRows: {key: string; value: string}[];
    bodyType: string;
    body: string;
    label: string;
    ok: boolean;
}[]>([]);

// ============================ 历史持久化 ============================
// 存储走 bridge.storage（底层是宿主扩展页的 localStorage，按插件 id 隔离）。
// 选它而不是 chrome.storage：插件跑在不透明源沙箱里，碰不到宿主 chrome API，
// 一切宿主能力都从桥走——这也是内核「适配层封平台、插件零依赖」的边界设计。
// 只存这 10 条快照，不存响应体：响应是临时的，请求现场才是要恢复的东西。
const HISTORY_STORAGE_KEY = "history";

const persistHistory = () => {
    // JSON 深拷贝两个目的：① 剥掉 Vue 响应式 Proxy（跨 postMessage 结构化克隆
    // 对 Proxy 的行为不可靠）；② 保证落盘的是纯数据。
    // 失败静默吞掉——持久化是锦上添花，不能因为它打断发送主流程。
    try {
        const store = bridge()?.storage;
        if (!store?.set) return;
        Promise.resolve(store.set(HISTORY_STORAGE_KEY, JSON.parse(JSON.stringify(history.value)))).catch(() => {});
    } catch { /* 存储异常不阻断主流程 */ }
};

/** 启动时从 storage 恢复历史，并把最近一次请求静默填回表单（无 toast，不打扰） */
const loadHistory = async () => {
    try {
        const saved = await bridge()?.storage?.get?.(HISTORY_STORAGE_KEY);
        if (!Array.isArray(saved) || !saved.length) return;
        // 逐条结构校验：脏数据/旧版本字段缺失时不让表单恢复出半残状态
        const valid = saved.filter((item: any) =>
            item && typeof item.url === "string" && typeof item.method === "string"
        ).slice(0, HISTORY_LIMIT);
        history.value = valid;
        // 自动恢复最近一次请求：这就是「下午调一半、晚上接着调」的核心体验。
        // 恢复的是完整请求现场（方法/URL/头/体），而不是只填个 URL 让用户猜。
        const last = history.value[0];
        if (last) {
            method.value = last.method;
            url.value = last.url;
            headerRows.value = (Array.isArray(last.headerRows) ? last.headerRows : [])
                .map((row: any) => ({key: String(row?.key ?? ""), value: String(row?.value ?? "")}));
            if (!headerRows.value.length) headerRows.value = [{key: "", value: ""}];
            bodyType.value = typeof last.bodyType === "string" ? last.bodyType : "none";
            body.value = typeof last.body === "string" ? last.body : "";
        }
    } catch { /* storage 不可用时保持空历史，等同首次使用 */ }
};
loadHistory();

/** 状态色：与内核主题变量一致——2xx 用主题青绿(#1abc9c)，4xx/5xx 用对比红(#ed4014)，其余橙 */
const responseColor = computed(() => {
    if (!response.value) return "";
    if (response.value.ok) return "#1abc9c";
    if (response.value.status >= 400) return "#ed4014";
    return "#e67e22";
});

/** Body 类型下拉选项（Card 工具条内的 Select 需要 {value,label} 结构） */
const bodyTypeOptions = BODY_TYPES.map(item => ({value: item.value, label: t(item.label)}));

/** 响应头文本化（Textarea 单向展示） */
const respHeadersText = computed(() => {
    if (!response.value) return "";
    return Object.entries(response.value.headers || {}).map(([k, v]) => `${k}: ${v}`).join("\n");
});

/**
 * 响应体展示：JSON 自动美化缩进，解析失败原样展示。
 * 美化判断不完全依赖 Content-Type——很多后端返回 text/plain 的 JSON，
 * 直接尝试解析比只看头更符合测试直觉。
 */
const prettyBody = computed(() => {
    if (!response.value) return "";
    try {
        return JSON.stringify(JSON.parse(response.value.body), null, 2);
    } catch {
        return response.value.body;
    }
});

const formatSize = (text: string): string => {
    // TextEncoder 按 UTF-8 计算真实字节数（中文等多字节字符不会少算）
    const bytes = new TextEncoder().encode(text || "").length;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

// ============================ 导入解析器 ============================
// v1 只覆盖 DevTools 最常用的两种输出（复制为 fetch / 复制为 cURL bash）。
// 解析器是纯静态文本提取，绝不 eval 用户粘贴的代码——粘贴内容来自抓包，
// 可能包含不可信文本，eval 等于在扩展沙箱里执行任意代码。

/**
 * 从 src[start] 开始读取一个完整的 JS 字符串字面量（处理反斜杠转义）。
 * @returns 字面量的真实内容与结束位置（引号后一位）；start 不是引号则返回 null
 */
const readStringLiteral = (src: string, start: number): {value: string; end: number} | null => {
    const quote = src[start];
    if (quote !== "\"" && quote !== "'" && quote !== "`") return null;
    let value = "";
    let i = start + 1;
    while (i < src.length) {
        const ch = src[i];
        if (ch === "\\") {
            // 还原常见转义序列；\uXXXX 用 fromCharCode，其余未知转义保留原字符
            const next = src[i + 1];
            if (next === "u") {
                const hex = src.slice(i + 2, i + 6);
                if (/^[0-9a-fA-F]{4}$/.test(hex)) {
                    value += String.fromCharCode(parseInt(hex, 16));
                    i += 6;
                    continue;
                }
                value += next;
                i += 2;
                continue;
            }
            const map: Record<string, string> = {n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", "0": "\0"};
            value += map[next] ?? next;
            i += 2;
            continue;
        }
        if (ch === quote) {
            return {value, end: i + 1};
        }
        value += ch;
        i += 1;
    }
    return null; // 引号未闭合，视为格式损坏
};

/**
 * 从 openIdx 的开括号开始做配对扫描，返回闭括号下标。
 * 扫描时跳过字符串字面量内部，避免字符串里的 { } 干扰配对。
 */
const matchBracket = (src: string, openIdx: number, open: string, close: string): number => {
    let depth = 0;
    for (let i = openIdx; i < src.length; i++) {
        const lit = readStringLiteral(src, i);
        if (lit) {
            i = lit.end - 1; // for 循环会 +1，这里先跳到字面量结尾
            continue;
        }
        if (src[i] === open) depth += 1;
        if (src[i] === close) {
            depth -= 1;
            if (depth === 0) return i;
        }
    }
    return -1;
};

/** 解析 DevTools「复制为 fetch」：fetch(url, {method, headers, body, ...执行选项}) */
const parseFetchSnippet = (src: string) => {
    const openIdx = src.search(/\bfetch\s*\(/);
    if (openIdx < 0) return null;
    const parenIdx = src.indexOf("(", openIdx);
    // 第一个参数：URL 字符串字面量
    let i = parenIdx + 1;
    while (i < src.length && /\s/.test(src[i])) i++;
    const urlLit = readStringLiteral(src, i);
    if (!urlLit) return null;
    const result: {url: string; method?: string; headers?: Record<string, string>; body?: string; bodyRaw?: boolean} = {
        url: urlLit.value,
    };
    // 第二个参数：options 对象（可选）
    let j = urlLit.end;
    while (j < src.length && /\s/.test(src[j])) j++;
    if (src[j] !== ",") return result;
    j++;
    while (j < src.length && /\s/.test(src[j])) j++;
    if (src[j] !== "{") return result;
    const objEnd = matchBracket(src, j, "{", "}");
    if (objEnd < 0) return result;
    const options = src.slice(j + 1, objEnd);

    /**
     * 在 options 文本中定位某个选项键。
     * 注意：DevTools 输出的键是带引号的（"method": ...），所以引号必须可选；
     * 前导 (?:^|[,{\s]) 锚定键的起点，避免误匹配 "rawBody" 这类包含目标词的键。
     */
    const findOption = (name: string): RegExpExecArray | null =>
        new RegExp(`(?:^|[,{\\s])["']?${name}["']?\\s*:`, "i").exec(options);

    // method: "POST" 等字符串字面量
    const methodMatch = findOption("method");
    if (methodMatch) {
        let k = methodMatch.index + methodMatch[0].length;
        while (k < options.length && /\s/.test(options[k])) k++;
        const lit = readStringLiteral(options, k);
        if (lit) result.method = lit.value;
    }

    // headers: { "k": "v", ... }（非字符串值跳过，符合 v1 容忍度）
    const headersMatch = findOption("headers");
    if (headersMatch) {
        let k = headersMatch.index + headersMatch[0].length;
        while (k < options.length && /\s/.test(options[k])) k++;
        if (options[k] === "{") {
            const hEnd = matchBracket(options, k, "{", "}");
            const body = options.slice(k + 1, hEnd);
            const headers: Record<string, string> = {};
            const pair = /(["'`])((?:\\.|(?!\1).)*)\1\s*:\s*(["'])((?:\\.|(?!\3).)*)\3/g;
            let m: RegExpExecArray | null;
            while ((m = pair.exec(body)) !== null) {
                // 键/值的转义序列统一由 readStringLiteral 的规则处理不了正则捕获，
                // 这里做轻量反转义（\" \\ \n \t）已覆盖 DevTools 输出的全部常见形态
                const key = m[2].replace(/\\(.)/g, "$1");
                const value = m[4].replace(/\\(.)/g, "$1").replace(/\\n/g, "\n").replace(/\\t/g, "\t");
                headers[key] = value;
            }
            if (Object.keys(headers).length > 0) result.headers = headers;
        }
    }

    // body: 三种形态——字符串字面量 / JSON.stringify(对象) / 其他表达式（标记人工确认）
    const bodyMatch = findOption("body");
    if (bodyMatch) {
        let k = bodyMatch.index + bodyMatch[0].length;
        while (k < options.length && /\s/.test(options[k])) k++;
        const lit = readStringLiteral(options, k);
        if (lit) {
            result.body = lit.value;
        } else if (/^JSON\.stringify\s*\(/i.test(options.slice(k))) {
            // JSON.stringify({...})：提取对象源码原文，交由用户在 Body 框确认格式
            const pIdx = options.indexOf("(", k);
            const pEnd = matchBracket(options, pIdx, "(", ")");
            if (pEnd > pIdx) {
                result.body = options.slice(pIdx + 1, pEnd).trim();
                result.bodyRaw = true;
            }
        } else {
            // 变量/函数调用等动态 body：截取其源码片段提示人工确认
            const lineEnd = options.indexOf("\n", k);
            result.body = options.slice(k, lineEnd < 0 ? undefined : lineEnd).replace(/,\s*$/, "").trim();
            result.bodyRaw = true;
        }
    }
    return result;
};

/** cURL 词法切分：处理单/双引号、反斜杠转义、行尾 \ 续行 */
const tokenizeCurl = (raw: string): string[] => {
    const src = raw.replace(/\\\r?\n/g, " "); // 续行合并为空格
    const tokens: string[] = [];
    let i = 0;
    while (i < src.length) {
        const ch = src[i];
        if (/\s/.test(ch)) {
            i++;
            continue;
        }
        if (ch === "'" || ch === "\"") {
            const lit = readStringLiteral(src, i);
            if (lit) {
                tokens.push(lit.value);
                i = lit.end;
                continue;
            }
        }
        // 裸 token：读到下一个空白或引号
        let value = "";
        while (i < src.length && !/\s/.test(src[i]) && src[i] !== "'" && src[i] !== "\"") {
            if (src[i] === "\\" && i + 1 < src.length) {
                i++; // 裸上下文里的 \x 转义保留原字符
            }
            value += src[i];
            i++;
        }
        tokens.push(value);
    }
    return tokens;
};

/** 解析「复制为 cURL (bash)」：-X 方法、-H 头、-d/--data-raw body、--url/裸 URL */
const parseCurlSnippet = (raw: string) => {
    const tokens = tokenizeCurl(raw);
    const result: {url?: string; method?: string; headers?: Record<string, string>; body?: string} = {};
    let hasBody = false;
    for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];
        const next = () => tokens[++i];
        if (tk === "-X" || tk === "--request") {
            result.method = next();
        } else if (tk === "-H" || tk === "--header") {
            const head = next() || "";
            const idx = head.indexOf(":");
            if (idx > 0) {
                result.headers = result.headers || {};
                result.headers[head.slice(0, idx).trim()] = head.slice(idx + 1).trim();
            }
        } else if (tk === "-d" || tk === "--data" || tk === "--data-raw" || tk === "--data-ascii" || tk === "--data-binary") {
            result.body = next();
            hasBody = true;
        } else if (tk === "--data-urlencode") {
            // 简化处理：不做 urlencode 反解，原样放入 body 由用户确认
            result.body = next();
            hasBody = true;
        } else if (tk === "--url") {
            result.url = next();
        } else if (tk === "-b" || tk === "--cookie") {
            // Cookie 单独成头记录，导入后由统一逻辑剔除并提示
            result.headers = result.headers || {};
            result.headers["cookie"] = next() || "";
        } else if (/^https?:\/\//i.test(tk)) {
            result.url = tk;
        }
        // 其余 flag（--compressed、-s、-k 等）与未识别 token 一律忽略
    }
    if (!result.url) return null;
    // curl 语义：给了 -d 而没给 -X 时默认 POST
    if (hasBody && !result.method) result.method = "POST";
    return result;
};

/**
 * 应用解析结果到表单。
 * 返回值：null 表示解析失败；否则返回提示消息数组（成功导入 + Cookie 剔除等）。
 */
const applyParsed = (parsed: any): string[] | null => {
    if (!parsed || !parsed.url) return null;
    const notices: string[] = [];
    url.value = parsed.url;
    if (parsed.method) {
        const m = parsed.method.toUpperCase();
        method.value = (METHODS as readonly string[]).includes(m) ? m : "GET";
    }
    if (parsed.headers) {
        const rows: {key: string; value: string}[] = [];
        for (const [key, value] of Object.entries(parsed.headers)) {
            // Cookie 是 Fetch 规范的 forbidden header，浏览器 fetch() 会「静默丢弃」：
            // 留着会让用户误以为鉴权带上了、实际没带，不如明确剔除并说明原因
            if (key.toLowerCase() === "cookie") {
                notices.push(t("httpClient_cookie_stripped"));
                continue;
            }
            rows.push({key, value: String(value)});
        }
        headerRows.value = rows.length > 0 ? rows : [{key: "", value: ""}];
    }
    if (parsed.body !== undefined && parsed.body !== "") {
        bodyType.value = "raw";
        body.value = String(parsed.body);
        if (parsed.bodyRaw) {
            notices.push(t("httpClient_unparsed_body"));
        }
    } else {
        bodyType.value = "none";
        body.value = "";
    }
    return notices;
};

/** 从剪贴板读取（由宿主扩展页代读，沙箱自身无剪贴板权限）并填入解析框 */
const importFromClipboard = async () => {
    showImport.value = true;
    const text = await bridge()?.paste?.();
    if (text) {
        importText.value = text;
    }
};

/** 解析导入框内容：fetch 优先，其次 cURL；结果只填表单不发送 */
const parseImport = () => {
    errorInfo.value = "";
    warnings.value = [];
    const src = importText.value.trim();
    if (!src) return;
    let parsed: any = null;
    let kind = "";
    if (/\bfetch\s*\(/.test(src)) {
        parsed = parseFetchSnippet(src);
        kind = "fetch";
    }
    if (!parsed && /^\s*curl\b/i.test(src)) {
        parsed = parseCurlSnippet(src);
        kind = "cURL";
    }
    const notices = parsed ? applyParsed(parsed) : null;
    if (!notices) {
        errorInfo.value = t("httpClient_import_failed");
        return;
    }
    warnings.value = notices;
    bridge()?.notify?.(t("httpClient_import_ok", [kind]), "success");
};

// ============================ 只换 host ============================

/**
 * 把请求 URL 的协议/主机/端口整体替换为本地前缀，完整保留 path / query / hash。
 * 这不是环境变量系统——就是一次性的文本重组，刷新即清空。
 * Headers 与 Body 一律不动，正好实现「延续其他请求入参」的复现诉求。
 */
const replaceHost = () => {
    errorInfo.value = "";
    try {
        // 容错：前缀没写协议时默认按 http:// 处理（本地服务几乎都是 http）
        const prefix = /^https?:\/\//i.test(localPrefix.value.trim())
            ? localPrefix.value.trim()
            : `http://${localPrefix.value.trim()}`;
        const local = new URL(prefix);
        const target = new URL(url.value);
        url.value = `${local.protocol}//${local.host}${target.pathname}${target.search}${target.hash}`;
    } catch {
        errorInfo.value = t("httpClient_replace_invalid");
    }
};

// ============================ 发送与响应 ============================

/** 组装最终请求头：自动 Content-Type 优先级低于用户显式设置的同名头 */
const buildHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (bodyType.value === "json") {
        headers["content-type"] = "application/json";
    } else if (bodyType.value === "form") {
        headers["content-type"] = "application/x-www-form-urlencoded";
    }
    for (const row of headerRows.value) {
        if (row.key.trim()) {
            headers[row.key.trim()] = row.value;
        }
    }
    return headers;
};

const sendRequest = async () => {
    errorInfo.value = "";
    warnings.value = [];
    response.value = null;
    const target = url.value.trim();
    if (!target) {
        errorInfo.value = t("httpClient_error_empty_url");
        return;
    }
    try {
        new URL(target);
    } catch {
        errorInfo.value = t("httpClient_error_invalid_url");
        return;
    }
    const payloadBody = bodyType.value === "none" || method.value === "GET" || method.value === "HEAD"
        ? undefined
        : body.value;
    loading.value = true;
    try {
        const resp = await bridge()?.proxyFetch?.({
            url: target,
            method: method.value,
            headers: buildHeaders(),
            body: payloadBody,
            // 显式拉满内核允许的 60s（不传走默认 30s）。不加用户设置项：
            // 内核上限就 60s，开放调节意义不大；60s 覆盖慢接口/冷启动场景。
            timeoutMs: 60_000,
        });
        response.value = resp;
        showRespHeaders.value = false;
    } catch (e) {
        const message = (e as Error)?.message || String(e);
        // 未授权错误由内核门卫给出，附上引导文案与待授权站点，让用户一步到位
        if (message.includes("网络权限")) {
            try {
                const parsed = new URL(target);
                errorInfo.value = t("httpClient_permission_hint", [`${parsed.protocol}//${parsed.host}`]);
            } catch {
                errorInfo.value = message;
            }
        } else if (message.includes("超时")) {
            errorInfo.value = `${t("httpClient_timeout")}: ${message}`;
        } else {
            errorInfo.value = `${t("httpClient_error")}: ${message}`;
        }
    } finally {
        loading.value = false;
        // 无论成败都记入历史：失败请求（超时/未授权）往往正是要反复调整重试的对象。
        // 快照是当时的完整请求状态，回填即可原样重发。
        pushHistory(response.value);
    }
};

/**
 * 记录一条请求快照到会话历史（最新在前，超出上限丢弃最旧）。
 * @param resp 本次请求的响应；成功记录状态码与耗时，失败记录「失败」标签
 */
const pushHistory = (resp: any) => {
    history.value.unshift({
        method: method.value,
        url: url.value.trim(),
        headerRows: headerRows.value.map(row => ({key: row.key, value: row.value})),
        bodyType: bodyType.value,
        body: body.value,
        label: resp ? `${resp.status} · ${resp.elapsedMs ?? 0}ms` : t("httpClient_history_failed"),
        ok: !!resp?.ok,
    });
    if (history.value.length > HISTORY_LIMIT) history.value.length = HISTORY_LIMIT;
    persistHistory();
};

/** 点击历史条目：把当时的完整请求状态回填到表单（深拷贝，避免历史被后续编辑污染） */
const restoreHistory = (index: number) => {
    const item = history.value[index];
    if (!item) return;
    method.value = item.method;
    url.value = item.url;
    headerRows.value = item.headerRows.map(row => ({key: row.key, value: row.value}));
    bodyType.value = item.bodyType;
    body.value = item.body;
    bridge()?.notify?.(t("httpClient_history_restored"), "success");
};

const clearHistory = () => {
    history.value = [];
    persistHistory(); // 清空也要落盘，否则下次启动又从旧数据复活
};

// ============================ 导出 cURL / fetch ============================
// 与导入解析器互为逆操作。导出目标场景是「贴给别人」：
//   cURL 贴终端/文档最通用；fetch 片段贴浏览器控制台或前端代码。
// 序列化只使用表单当前值，不发送任何请求。

/** shell 单引号安全包裹：POSIX 里单引号内无法转义单引号，用 '\''
 * 结束再转义再重开的标准写法 */
const shellQuote = (value: string): string => `'${value.replace(/'/g, `'\\''`)}'`;

/** 序列化为 cURL 命令行（单行；粘贴进终端直接可执行） */
const buildCurl = (): string => {
    const parts: string[] = ["curl", shellQuote(url.value.trim())];
    // GET 是 curl 默认方法；其余方法显式 -X，避免歧义
    if (method.value !== "GET") parts.push("-X", method.value);
    for (const [key, value] of Object.entries(buildHeaders())) {
        parts.push("-H", shellQuote(`${key}: ${value}`));
    }
    const payloadBody = bodyType.value === "none" || method.value === "GET" || method.value === "HEAD"
        ? ""
        : body.value;
    if (payloadBody) parts.push("--data-raw", shellQuote(payloadBody));
    return parts.join(" ");
};

/** 序列化为 fetch 片段（与 DevTools「复制为 fetch」同构，可直接回贴本插件解析） */
const buildFetch = (): string => {
    const options: Record<string, unknown> = {
        "headers": buildHeaders(),
        "method": method.value,
    };
    const payloadBody = bodyType.value === "none" || method.value === "GET" || method.value === "HEAD"
        ? ""
        : body.value;
    if (payloadBody) options["body"] = payloadBody;
    return `fetch(${JSON.stringify(url.value.trim())}, ${JSON.stringify(options, null, 2)})`;
};

const copyExport = async (text: string) => {
    // 不再自行 notify：内核 bridge 的 copy 成功回调已弹「已复制到剪贴板」，
    // 插件侧再弹会造成双 toast（用户实测反馈），提示职责归宿主。
    await bridge()?.copy?.(text);
};

/** 导出 cURL：URL 为空时给出与发送一致的校验提示，避免复制出残缺命令 */
const exportCurl = async () => {
    if (!url.value.trim()) {
        errorInfo.value = t("httpClient_error_empty_url");
        return;
    }
    errorInfo.value = "";
    await copyExport(buildCurl());
};

/** 导出 fetch：同上 */
const exportFetch = async () => {
    if (!url.value.trim()) {
        errorInfo.value = t("httpClient_error_empty_url");
        return;
    }
    errorInfo.value = "";
    await copyExport(buildFetch());
};

/** 复制原始响应体（不是美化后的——调试工具要保证与线上一致） */
const copyResponse = async () => {
    if (!response.value) return;
    // 同 copyExport：宿主 copy 已带成功提示，避免双 toast
    await bridge()?.copy?.(response.value.body);
};
</script>
