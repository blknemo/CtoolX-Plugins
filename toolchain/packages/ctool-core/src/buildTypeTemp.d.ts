// 程序自动生成文件无需手动修改



// 语言地区类型
type I18nLocale = "zh_CN" | "en"
// 语言key类型
type I18nKey = "component_upload_image" // 上传图片
     | "component_upload_file" // 上传文件
     | "component_upload_support_paste" // 提示: 支持直接粘贴文件
     | "component_content_type_text" // 文本
     | "component_content_type_base64" // Base64
     | "component_content_type_hex" // Hex
     | "component_content_type_hex_preserve_line_breaks" // 保留换行符
     | "component_content_type_upload" // 上传
     | "component_content_type_down" // 下载
     | "component_content_type_image" // 图片
     | "component_content_type_url" // Url
     | "component_content_output_analyse_encoding" // 自动识别编码
     | "component_content_output_url_safe" // Url 安全
     | "component_content_output_data_url" // DataUrl
     | "component_content_output_hex_type" // 类型
     | "component_content_output_hex_hex" // 字符串
     | "component_content_output_hex_dump" // Dump
     | "component_content_output_hex_caps" // 大小写
     | "component_content_output_hex_lower" // 小写
     | "component_content_output_hex_upper" // 大写
     | "component_content_output_hex_dump_format" // 格式
     | "component_content_output_hex_dump_width" // 宽度
     | "component_content_output_hex_dump_format_twos" // 2位
     | "component_content_output_hex_dump_format_fours" // 4位
     | "component_content_output_hex_dump_format_eights" // 8位
     | "component_content_output_hex_dump_format_sixteens" // 16位
     | "component_content_output_hex_dump_format_none" // 无分隔
     | "component_serialize_csv_table_row_object" // 行对象
     | "component_serialize_csv_table_keyed" // 关联数组
     | "component_serialize_csv_table_row_array" // 行数组
     | "component_serialize_csv_table_column_array" // 列数组
     | "component_serialize_properties_convert_to_json_tree" // 支持(.)多级
     | "component_serialize_csv_quoted" // 引号
     | "component_serialize_csv_table_header" // 表头
     | "component_serialize_xml_attribute_prefix" // 属性前缀
     | "component_serialize_text_add_quote" // 添加引号
     | "component_serialize_text_delimiter" // 分隔符
     | "component_editor_line_wrapping" // 自动换行
     | "component_editor_line_number" // 显示行号
     | "component_editor_multiple" // 列选择模式
     | "component_editor_goto" // 代码定位
     | "component_editor_search" // 查找/替换
     | "component_editor_inline" // 内联模式
     | "component_click_help" // 点击查看说明文档
     | "component_display_fold_option" // 折叠选项
     | "component_display_expand_option" // 展开选项
     | "main_locale" // zh_CN
     | "main_ui_ok" // 确认
     | "main_ui_error" // 错误: {0}
     | "main_ui_cancel" // 取消
     | "main_ui_reload" // 重新加载
     | "main_ui_prompt" // 提示
     | "main_ui_setting" // 设置
     | "main_ui_config" // 配置
     | "main_ui_reset" // 重置
     | "main_ui_save" // 保存
     | "main_ui_submit" // 提交
     | "main_ui_views" // 查看
     | "main_ui_clear" // 清空
     | "main_ui_more" // 更多
     | "main_ui_null" // 暂无数据
     | "main_ui_load" // 加载
     | "main_ui_close" // 关闭
     | "main_ui_return" // 返回
     | "main_ui_input" // 输入
     | "main_ui_output" // 输出
     | "main_ui_down" // 下载
     | "main_ui_issues" // 问题反馈
     | "main_ui_open_full" // 新建全屏窗口
     | "main_ui_open_devtools" // 打开开发者工具
     | "main_ui_success" // 处理成功 ^o^
     | "main_ui_paste" // 粘贴
     | "main_ui_copy" // 复制
     | "main_ui_copy_text_ok" // 复制成功 ^o^
     | "main_ui_copy_image_ok" // 图片已复制 ^o^
     | "main_ui_op" // 操作
     | "main_ui_toggle_light" // 切换深色模式
     | "main_ui_toggle_dark" // 切换浅色模式
     | "main_ui_clipboard" // 剪贴板
     | "main_ui_advanced" // 高级
     | "main_ui_simple" // 简单
     | "main_ui_reference" // 参考
     | "main_ui_keyword" // 关键字
     | "main_ui_enable" // 启用
     | "main_ui_disable" // 禁用
     | "main_ui_other" // 其他
     | "main_setting_language" // 语言
     | "main_setting_layout" // 页面布局
     | "main_setting_layout_complex" // 复杂
     | "main_setting_layout_simple" // 精简
     | "main_tools_lists" // 全部工具列表
     | "main_common_tool" // 常用工具
     | "main_common_drag" // 拖动相应工具按钮进行操作
     | "main_unselected_tool" // 未选择工具
     | "main_keyboard_setting" // 快捷键
     | "main_display_mode" // 主题
     | "main_display_mode_light" // 浅色
     | "main_display_mode_dark" // 深色
     | "main_display_mode_auto" // 自动
     | "main_copy_results_to_clipboard" // 自动复制结果到剪贴板
     | "main_read_content_from_clipboard" // 自动读取剪贴板内容
     | "main_read_clipboard_content_trim" // 读取剪贴板内容过滤首尾不可见字符
     | "main_keyboard_firefox_1" // 请手动设置快捷键
     | "main_keyboard_firefox_2" // 请打开附加组件管理器（about:addons），点击“管理扩展程序”右侧的设置按钮，选择“管理扩展快捷键”来修改这些快捷键。
     | "main_keyboard_firefox_3" // 操作方法
     | "main_history" // 历史记录
     | "main_history_clear" // 清空历史记录
     | "main_history_time" // 操作时间
     | "main_history_data" // 数据
     | "main_history_null" // 暂无历史记录
     | "main_sidebar_expand" // 显示侧边栏
     | "main_sidebar_collapse" // 隐藏侧边栏
     | "main_search_tool" // 搜索
     | "main_search_placeholder" // 搜索工具
     | "main_recently_use" // 最近使用
     | "main_clipboard_get" // 授权剪贴板权限
     | "main_clipboard_granted" // 剪贴板授权成功
     | "main_clipboard_denied" // 暂无剪贴板授权, 请手动授权
     | "main_clipboard_prompt" // 点击获取剪贴板授权
     | "main_new_version_found" // 发现新版本, 建议重新加载页面
     | "main_last_updated" // 最后更新: 
     | "main_network_request_proxy" // 网络请求代理
     | "main_network_request_proxy_prompt" // 当前功能需要访问网络, 由于平台安全限制(跨域问题)需要使用代理访问, 请到设置页面启用[网络请求代理]
     | "main_network_permission" // 网络权限
     | "main_network_permission_explain" // 插件访问网络需按站点授权, 授权保存在浏览器扩展权限中, 可随时撤销
     | "main_network_permission_grant" // 授权
     | "main_network_permission_revoke" // 撤销
     | "main_network_permission_input_placeholder" // 如 https://api.example.com 或 http://localhost:8080
     | "main_network_permission_invalid" // 请输入有效的 http(s) 站点地址
     | "main_network_permission_denied" // 浏览器未允许本次授权
     | "main_network_permission_granted" // 已授权 {0}
     | "main_network_permission_revoked" // 已撤销 {0}
     | "main_network_permission_empty" // 暂无已授权站点
     | "main_privacy_policy" // 隐私条款
     | "main_auto_fill" // 自动填充
     | "main_auto_fill_explain" // 优先使用 {0} 秒内历史数据
     | "main_history_icon_badge_hidden" // 隐藏历史记录图标角标
     | "main_content_clear" // 清空输入
declare const $t: (key: I18nKey | string, value?: Record<string, any> | any[], locale?: I18nLocale) => string