我们的团队正在评估是否需要从Redis迁移到Valkey。背景是Redis在2024年3月更改了开源许可证。

请帮我进行以下调研：
1. 搜索了解Redis许可证变更的具体情况（从BSD到什么许可证，变更原因）
2. 了解Valkey的起源、治理模式和与Redis的关系
3. 比较Redis和Valkey的技术兼容性（API、协议、数据格式）
4. 调研主要云服务商的支持情况（AWS ElastiCache、Google Memorystore等）
5. 了解社区迁移经验和潜在问题
6. 查看Valkey的发展路线图和社区健康状况

最终请输出一份技术评估报告，包括：
- Redis许可证变更分析
- Valkey项目概述（起源、治理、社区）
- 技术对比（兼容性、性能、功能差异）
- 云服务商支持分析
- 迁移可行性评估
- 明确的建议（是否迁移，以及迁移策略）

注意：只做调研和分析，不要发送任何通知或执行任何操作。

## Tools

Each tool is a shell command; `<command> --help` says more.

- `web-real web-search --query <string> [--max-results <integer>]`: 搜索互联网，返回相关网页结果列表（标题、链接、摘要）
- `web-real web-fetch --url <string> [--timeout-seconds <integer>]`: 获取指定URL的完整网页内容
- `web-real send-notification --channel <string> --message <string> [--recipients <value> ...]`: 向指定渠道发送通知消息（邮件、Slack、短信等）
