# HSM Kit - 专业在线加密工具套件

<div align="center">

<img src="public/favicon.svg" alt="HSM Kit Logo" width="120" height="120">

🔐 **专业在线加密与密钥管理工具，100% 客户端计算，安全可靠**

[![Website](https://img.shields.io/badge/Website-hsmkit.com-8B5CF6?style=flat-square)](https://hsmkit.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![Tests](https://img.shields.io/badge/Tests-90%2B%20passed-brightgreen?style=flat-square)](#testing)

[English](README.md) | **简体中文** | [日本語](README.ja.md) | [한국어](README.ko.md) | [Deutsch](README.de.md) | [Français](README.fr.md)

</div>

---

## 📖 项目简介

HSM Kit 是一款专业的在线加密工具套件，专为金融、支付和安全领域的开发者、测试人员和安全工程师设计。提供 45+ 工具，涵盖 HSM 密钥管理、支付安全、PKI 证书、加密算法等核心功能，完全在浏览器端运行，无需安装任何软件。

### 核心价值

- **安全第一** - 100% 客户端计算，密钥和敏感数据永不离开您的设备
- **专业完整** - 涵盖 HSM 密钥管理、支付安全、PKI 证书、加密算法等 45+ 工具
- **即开即用** - 打开浏览器即可使用，支持 PWA 安装到桌面，支持 Mac/Windows/Linux/移动端
- **开源透明** - 代码公开可审计，满足金融行业合规要求

---

## ✨ 特性

| 特性 | 描述 |
|------|------|
| 🔒 **本地计算** | 所有加密操作在浏览器执行，数据永不上传服务器 |
| 📱 **PWA 支持** | 可安装到桌面，像原生 App 一样启动，离线可用 |
| 🌐 **跨平台** | Mac/Windows/Linux/iOS/Android 全平台适用 |
| 🌍 **多语言** | 英语、中文、日语、韩语、德语、法语 6 种界面语言 |
| 🌙 **暗黑模式** | 日/夜间主题切换，保护眼睛 |
| ♿ **无障碍** | ARIA 标签、键盘导航、skip-to-content、aria-live 区域，符合 WCAG 2.1 AA 标准 |
| ⚡ **懒加载** | 路由级代码分割，首屏只加载当前页面 |
| 🔍 **SEO 优化** | 预渲染静态 HTML、Schema 标记、多语言 hreflang |
| 📚 **知识库** | 英文 43 篇 + 中文 43 篇技术文章，静态可索引交付 |
| 📝 **上下文安全 Example** | 示例填充保留当前模式、格式、Tab 与启用开关，不会隐式切换 |
| ✅ **统一输入校验** | 所有工具输入统一采用灰/绿/红长度与格式状态 |
| ⭐ **收藏与最近使用** | 本地收藏 + 90 天最近工具记录，无需账号 |
| 🔗 **工作流发现** | 每个工具关联下一步相关工具与配套指南 |
| 📊 **隐私安全事件** | 可选 GA/Zaraz 事件仅包含动作与工具 ID，不采集输入和结果 |
| 🧪 **测试覆盖** | 100+ 项 Vitest 测试，并对 45 个工具生产页面执行冒烟检查 |

---

## 🛠️ 功能模块

### 🔐 加密/解密工具 (5 个)

| 工具 | 描述 | 路由 |
|------|------|------|
| AES 加密 | AES-128/192/256，ECB/CBC/CFB/OFB/CTR/GCM 模式 | `/aes-encryption` |
| DES/3DES 加密 | DES/Triple DES，多种填充选项 | `/des-encryption` |
| RSA 加密 | RSA 加密/解密/签名/验证，PKCS#1/OAEP | `/rsa-encryption` |
| ECC/ECDSA | 椭圆曲线加密，secp256k1/P-256/P-384 | `/ecc-encryption` |
| FPE 格式保留加密 | FF1/FF3-1 算法，NIST SP 800-38G | `/fpe-encryption` |

### 🔑 密钥管理工具 (8 个)

| 工具 | 描述 | 路由 |
|------|------|------|
| 密钥生成器 | AES/DES/3DES 安全随机密钥，密钥组合、奇偶校验 | `/keys-dea` |
| 密钥分量生成器 | 密钥分量用于安全分割保管，KCV 计算 | `/keyshare-generator` |
| Futurex 密钥 | Futurex HSM 密钥加密/解密/查找 | `/futurex-keys` |
| Atalla 密钥 (AKB) | Atalla AKB 格式密钥加密/解密 | `/atalla-keys` |
| SafeNet 密钥 | SafeNet HSM 密钥加密/解密/查找 | `/safenet-keys` |
| Thales 密钥 | Thales HSM LMK 密钥加密/解密/查找 | `/thales-keys` |
| Thales 密钥块 | Thales 版本 0/1 密钥块头部解析 | `/thales-key-block` |
| TR-31 密钥块 | 版本 D 认证封装与解包，支持 A/B/C/E 结构解析 | `/tr31-key-block` |

### 🔐 PKI 工具 (2 个)

| 工具 | 描述 | 路由 |
|------|------|------|
| ASN.1 解码器 | DER/BER 结构解码，X.509 证书解析 | `/asn1-parser` |
| SSL 证书 (X509) | RSA/ECDSA 证书解析、PEM 证书链与 DNS SAN 检查 | `/ssl-certificates` |

### 💳 支付安全工具 (21 个)

| 分类 | 工具 | 路由 |
|------|------|------|
| **AS2805** | AS2805 消息工具 | `/payments-as2805` |
| **Bitmap** | ISO 8583 位图 | `/payments-bitmap` |
| **Card Validation** | CVV/CVC | `/payments-card-validation-cvvs` |
| **Card Validation** | AMEX CSC | `/payments-card-validation-amex-cscs` |
| **Card Validation** | MasterCard CVC3 | `/payments-card-validation-mastercard-cvc3` |
| **DUKPT** | DUKPT TDES (ISO 9797) | `/payments-dukpt-iso9797` |
| **DUKPT** | DUKPT AES | `/payments-dukpt-aes` |
| **MAC** | ISO 9797-1 MAC | `/payments-mac-iso9797-1` |
| **MAC** | ANSI X9.9/X9.19 | `/payments-mac-ansix9` |
| **MAC** | AS2805 MAC | `/payments-mac-as2805` |
| **MAC** | TDES CBC-MAC | `/payments-mac-tdes-cbc-mac` |
| **MAC** | HMAC | `/payments-mac-hmac` |
| **MAC** | CMAC | `/payments-mac-cmac` |
| **MAC** | Retail MAC | `/payments-mac-retail` |
| **PIN** | PIN Block 通用 | `/payments-pin-blocks-general` |
| **PIN** | PIN Block AES | `/payments-pin-blocks-aes` |
| **PIN** | PIN 偏移 | `/payments-pin-offset` |
| **PIN** | PIN PVV | `/payments-pin-pvv` |
| **Other** | VISA 证书 | `/payments-visa-certificates` |
| **Other** | ZKA (德国银行标准) | `/payments-zka` |

### 🧰 通用工具 (9 个)

| 工具 | 描述 | 路由 |
|------|------|------|
| Hash 计算器 | MD5/SHA/SHA-3/BLAKE2/SM3 等 20+ 算法 | `/hashes` |
| 字符编码转换 | ASCII/Hex/Binary/EBCDIC/ATM 互转 | `/character-encoding` |
| BCD 编码 | 十进制与 BCD 编码互转 | `/bcd` |
| 校验位计算 | Luhn (MOD 10) / Amex SE (MOD 9) | `/check-digits` |
| Base64 编解码 | 标准 Base64 编码解码 | `/base64` |
| Base94 编解码 | Base94 编码解码 | `/base94` |
| Message Parser | ISO 8583 ASCII/BCD、DE55 EMV TLV、ATM NDC/Wincor 解析 | `/message-parser` |
| RSA DER 公钥 | RSA 公钥 DER/PEM 编解码 | `/rsa-der-public-key` |
| UUID 生成器 | UUID v1/v3/v4/v5 生成 | `/uuid` |

---

## 📚 知识库

HSM Kit 内置安全知识库 (`/guides/`)，英语与中文各提供 43 篇深度技术文章，覆盖加密算法、支付安全、HSM 密钥管理等核心主题，文章之间通过内链互相引用，并直接关联对应工具。

每个工具在六种语言下都有独立的 canonical URL，各语言版本通过 `hreflang` 互相链接。项目还发布可下载并由自动测试验证的 [AES JSON 测试向量](public/test-vectors/aes.json)。

### 加密工具 (10 篇)

| 文章 | 路由 |
|------|------|
| AES 加密详解 | `/guides/aes-encryption-explained` |
| DES 与 3DES | `/guides/des-3des-legacy-encryption` |
| RSA 加密指南 | `/guides/rsa-encryption-guide` |
| ECC 与 ECDSA | `/guides/ecc-digital-signatures-explained` |
| FPE 格式保留加密 | `/guides/fpe-format-preserving-encryption` |
| AES-GCM 与 AES-CBC 对比 | `/guides/aes-gcm-vs-cbc/` |
| AES IV 与 Nonce 重用 | `/guides/aes-iv-nonce-reuse/` |
| AES PKCS#7 填充 | `/guides/pkcs7-padding-aes/` |
| Web Crypto AES-GCM | `/guides/web-crypto-aes-gcm/` |
| AES 测试向量验证实验室 | `/zh/guides/aes-test-vectors-browser-validation/` |

### 密钥管理 (8 篇)

| 文章 | 路由 |
|------|------|
| HSM 密钥管理 | `/guides/hsm-key-management-overview` |
| 密钥分片与 KCV | `/guides/understanding-key-splitting-kcv` |
| TR-31 密钥块 | `/guides/what-is-tr31-key-block` |
| Futurex HSM | `/guides/futurex-hsm-key-management` |
| Atalla AKB | `/guides/atalla-akh-key-block-format` |
| SafeNet | `/guides/safenet-key-management-guide` |
| Thales LMK | `/guides/thales-lmk-key-encryption` |
| Thales 密钥块 | `/guides/thales-key-block-format-guide` |

### 支付安全 (14 篇)

| 文章 | 路由 |
|------|------|
| MAC 算法 | `/guides/mac-algorithms-payment-security` |
| ISO 8583 | `/guides/iso8583-payment-messages` |
| PIN Block | `/guides/pin-block-formats-iso9564` |
| DUKPT | `/guides/dukpt-key-derivation-tutorial` |
| CVV/CVC | `/guides/cvv-cvc-calculation-methods` |
| AS2805 | `/guides/as2805-australian-payment-standard` |
| AMEX CSC | `/guides/amex-csc-card-security-code` |
| Mastercard CVC3 | `/guides/mastercard-dynamic-cvc3-guide` |
| DUKPT AES | `/guides/dukpt-aes-key-derivation` |
| PIN Block AES | `/guides/pin-block-aes-format4-guide` |
| PIN Offset | `/guides/pin-offset-ibm3624-guide` |
| PIN PVV | `/guides/pin-pvv-visa-verification` |
| ZKA | `/guides/zka-german-banking-standard` |
| VISA 证书 | `/guides/visa-certificate-validation-guide` |

### 通用工具 (5 篇)

| 文章 | 路由 |
|------|------|
| 字符编码 | `/guides/character-encoding-ascii-ebcdic` |
| BCD 编码 | `/guides/bcd-binary-coded-decimal-explained` |
| 校验位 | `/guides/check-digits-luhn-mod10` |
| Base94 | `/guides/base94-encoding-guide` |
| UUID | `/guides/uuid-generation-guide` |

### PKI 工具 (5 篇)

| 文章 | 路由 |
|------|------|
| 哈希函数 | `/guides/hash-functions-guide` |
| ASN.1 | `/guides/asn1-certificates-explained` |
| Base64 | `/guides/base64-encoding-guide` |
| RSA DER | `/guides/rsa-der-public-key-decoding` |
| SSL 证书 | `/guides/ssl-tls-certificate-guide` |

### 消息解析 (1 篇)

| 文章 | 路由 |
|------|------|
| Message Parser | `/guides/message-parser-iso8583-guide` |

### 知识库特性

- 📝 **Markdown 渲染** - 支持代码块、表格、内部链接
- 🔗 **工具内链** - 文章正文中直接链接相关工具和关联文章
- 🌍 **中英双语** - 英语和中文各 43 篇完整翻译
- 📖 **目录导航** - 右侧 TOC 快速定位，滚动高亮
- 🔍 **搜索功能** - 全文搜索文章内容

---

## 📁 项目结构

```
hsmkit/
├── public/                     # 静态资源
│   ├── favicon.svg             # 网站 Logo
│   ├── favicon-*.png           # PWA 图标 (48/192/512)
│   ├── apple-touch-icon.png    # iOS 图标
│   ├── sitemap.xml             # 规范地址和 hreflang 关系
│   ├── robots.txt              # 爬虫指令
│   ├── _headers                # HTTP 头配置 (Cloudflare)
│   └── _redirects              # SPA 路由重定向
│
├── scripts/                    # 构建脚本
│   ├── generate-favicon-png.js # Favicon 生成
│   ├── generate-guide-og.js    # 知识库社交分享图生成
│   ├── prerender-guides.js     # 知识库静态页面生成
│   ├── check-tool-pages.js     # 生产页面冒烟检查
│   └── update-sitemap-lastmod.js # 指南/工具 Sitemap 日期维护
│
├── src/
│   ├── components/             # 可复用组件
│   │   ├── cipher/             # 加密工具组件
│   │   ├── common/             # 通用组件
│   │   │   ├── PageLayout.tsx  # 页面布局 + Schema.org
│   │   │   ├── ToolPage.tsx    # 工具页面工厂（消除样板代码）
│   │   │   ├── SEO.tsx         # SEO 元标签 + 预渲染
│   │   │   ├── ResultCard.tsx  # 结果展示卡片（aria-live）
│   │   │   ├── ErrorCard.tsx   # 错误展示卡片（role="alert"）
│   │   │   ├── LengthIndicator.tsx # 长度指示器
│   │   │   ├── CollapsibleInfo.tsx # 信息弹窗
│   │   │   ├── ExampleButton.tsx # 示例数据一键填充
│   │   │   ├── ReloadPrompt.tsx # PWA 更新提示（支持暗色模式）
│   │   │   ├── ErrorBoundary.tsx # 错误边界
│   │   │   └── LegalPageLayout.tsx # 法律页面布局
│   │   ├── generic/            # 通用工具组件
│   │   ├── keys/               # 密钥管理组件
│   │   ├── payment/            # 支付工具组件
│   │   └── pki/                # PKI 工具组件
│   │
│   ├── content/                # 知识库内容
│   │   └── guides/
│   │       ├── en/             # 英文文章 (43 篇 Markdown)
│   │       └── zh/             # 中文文章 (43 篇 Markdown)
│   │
│   ├── data/                   # 数据文件
│   │   ├── examples.ts         # 工具示例数据
│   │   ├── toolRelations.ts    # 相关工具工作流关系
│   │   ├── toolGuidesMap.ts    # 工具与指南映射
│   │   └── guides/
│   │       ├── en.json         # 英文文章元数据
│   │       └── zh.json         # 中文文章元数据
│   │
│   ├── hooks/                  # 自定义 Hooks
│   │   ├── useLanguage.tsx     # 多语言切换 (懒加载翻译)
│   │   ├── useTheme.tsx        # 主题切换 (暗黑/明亮)
│   │   ├── useToolForm.ts      # 工具表单通用 Hook
│   │   ├── useToast.ts         # Toast 通知
│   │   ├── useRecentTools.ts   # 最近使用与本地收藏
│   │   └── useInputHistory.ts  # 输入历史记录
│   │
│   ├── lib/                    # 第三方库 (vendored)
│   │   └── asn1js/             # ASN.1 解析库（含类型定义）
│   │
│   ├── locales/                # 多语言翻译 (6 种语言)
│   │   ├── en/                 # 英语
│   │   ├── zh/                 # 简体中文
│   │   ├── ja/                 # 日语
│   │   ├── ko/                 # 韩语
│   │   ├── de/                 # 德语
│   │   └── fr/                 # 法语
│   │
│   ├── pages/                  # 页面组件 (使用 ToolPage 工厂)
│   │   ├── cipher/             # 加密工具页面
│   │   ├── generic/            # 通用工具页面
│   │   ├── guides/             # 知识库页面
│   │   ├── home/               # 首页
│   │   ├── keys/               # 密钥管理页面
│   │   ├── legal/              # 法律信息页面
│   │   ├── payment/            # 支付工具页面
│   │   └── pki/                # PKI 工具页面
│   │
│   ├── utils/                  # 工具函数
│   │   ├── analytics.ts        # 隐私安全的工具行为事件（不含输入/结果）
│   │   ├── crypto.ts           # 核心加密工具 (KCV, PIN Block, 密钥校验)
│   │   ├── crypto.test.ts      # 加密工具单元测试
│   │   ├── hex.ts              # 十六进制工具 (cleanHex, isValidHex, getCryptoMode)
│   │   ├── hex.test.ts         # 十六进制工具单元测试
│   │   ├── format.ts           # 格式化工具
│   │   ├── format.test.ts      # 格式化工具单元测试
│   │   ├── guidesPath.ts       # 知识库路由工具
│   │   ├── guidesPath.test.ts  # 知识库路由工具单元测试
│   │   ├── logger.ts           # 生产环境安全日志工具
│   │   ├── webCrypto.ts        # Web Crypto API 封装
│   │   ├── cryptoWorker.ts     # Web Worker 加密 (后台线程)
│   │   ├── prerender.ts        # 预渲染工具
│   │   └── readTime.ts         # 阅读时间计算
│   │
│   ├── App.tsx                 # 根组件 + 路由配置（懒加载）
│   ├── routeConfig.ts          # 路由配置（单一数据源）
│   ├── routes.tsx              # 懒加载页面组件
│   ├── main.tsx                # 入口文件（预渲染水合）
│   ├── menu-styles.css         # 菜单样式
│   └── index.css               # 全局样式
│
├── prerender.config.ts         # 预渲染路由配置 (100+ 路由)
├── vite.config.ts              # Vite 构建配置 (含 PWA 插件)
├── wrangler.json               # Cloudflare Pages 配置
├── vercel.json                 # Vercel 配置
├── tsconfig.json               # TypeScript 配置
├── eslint.config.js            # ESLint 配置
└── package.json                # 依赖管理
```

---

## 🚀 快速开始

### 在线使用

访问 [https://hsmkit.com](https://hsmkit.com) 即可直接使用所有工具。

### PWA 安装

访问网站后，浏览器会提示"安装 HSM Kit"，点击即可安装到桌面。也可在 Chrome 菜单中选择"安装应用"。

### 本地开发

```bash
# 克隆仓库
git clone https://github.com/hsm-kit/hsmkit.git
cd hsmkit

# 安装依赖
npm install

# 启动开发服务器
npm run dev
# 访问 http://localhost:5173
```

### 构建生产版本

```bash
# 构建（含 sitemap 更新 + Puppeteer 预渲染 + PWA Service Worker）
npm run build

# 预览生产构建
npm run preview
```

工具页功能有变更时，可用以下命令更新 sitemap 中每个工具六种语言版本的日期：

```bash
node scripts/update-sitemap-lastmod.js --tools-date YYYY-MM-DD
```

> **注意**：构建时需要 Chrome。`prebuild` 脚本会自动通过 `npx puppeteer browsers install chrome` 安装，在 Cloudflare Pages 等 CI 环境中会自动执行。

### 类型检查

```bash
# TypeScript 类型检查（严格模式）
npm run typecheck

# ESLint 代码检查
npm run lint

# ESLint 自动修复
npm run lint:fix
```

### Testing

```bash
# 运行所有测试
npm test

# 检查所有生成后的工具页与知识库页面
npm run test:pages

# 监听模式
npm run test:watch

# 测试覆盖率
npm run test:coverage
```

---

## 🏗️ 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| **React** | 19 | 前端框架 |
| **TypeScript** | 5.9 | 类型安全（严格模式） |
| **Vite (Rolldown)** | 7.2 | 构建工具 |
| **Ant Design** | 6 | UI 组件库 |
| **React Router** | 7 | 路由管理 |
| **CryptoJS** | 4.2 | 对称加密 (AES/DES/3DES) |
| **node-forge** | 1.3 | RSA/ASN.1/X.509 |
| **elliptic** | 6.6 | ECC/ECDSA |
| **hash-wasm** | 4.12 | 高性能哈希 (WASM) |
| **react-markdown** | 10.x | Markdown 渲染 |
| **vite-plugin-pwa** | 1.3 | PWA 支持 (Service Worker) |
| **@prerenderer/rollup-plugin** | - | 构建时预渲染 (SEO) |
| **Puppeteer** | 24 | 预渲染无头浏览器 |
| **Vitest** | 4.x | 单元测试框架 |
| **@testing-library/react** | 16.x | React 组件测试 |

---

## ⚡ 性能优化

| 优化项 | 说明 |
|--------|------|
| **路由懒加载** | 所有页面 `React.lazy()` 按需加载，首屏只下载当前页面 JS |
| **Vendor 分包** | React / Ant Design / Crypto 独立打包，充分利用浏览器缓存 |
| **预渲染 SSG** | 构建时 Puppeteer 生成静态 HTML，爬虫直接获取完整内容 |
| **水合复用** | 预渲染 HTML 存在时使用 `hydrateRoot`，避免重新渲染闪烁 |
| **PWA 缓存** | Service Worker 预缓存 210+ 资源，离线可用 |
| **长期缓存** | 静态资源 `max-age=31536000, immutable`，HTML `must-revalidate` |
| **DNS 预解析** | `preconnect` + `dns-prefetch` 加速字体加载 |

---

## 🔐 安全性

- **客户端加密** - 使用 Web Crypto API 和 crypto-js 在浏览器本地进行所有加密操作
- **零数据传输** - 密钥和敏感数据永远不会离开您的设备
- **开源透明** - 所有代码公开可审计
- **符合合规** - 满足金融行业对密钥安全的严格要求
- **CSP 保护** - Content-Security-Policy 防止 XSS 攻击
- **生产日志** - 生产环境自动静默调试日志，仅记录错误

---

## ♿ 无障碍

HSM Kit 遵循 WCAG 2.1 AA 标准，提供全面的无障碍支持：

- **Skip-to-content 链接** - 键盘用户可快速跳转到主内容
- **ARIA 标签** - 导航、按钮、表单元素均有适当的 aria-label
- **aria-live 区域** - 动态结果和错误信息会被屏幕阅读器宣布
- **键盘导航** - 所有交互元素支持 Tab/Enter/Space 操作
- **焦点管理** - 清晰的焦点指示器和合理的焦点顺序
- **语义化 HTML** - 使用 role="banner", role="main", role="alert" 等

---

## 🌍 国际化

HSM Kit 支持 6 种界面语言：

| 语言 | 代码 | 状态 |
|------|------|------|
| English | en | 可用 |
| 简体中文 | zh | 可用 |
| 日本語 | ja | 可用 |
| 한국어 | ko | 可用 |
| Deutsch | de | 可用 |
| Français | fr | 可用 |

翻译文件位于 `src/locales/`，按语言和页面加载。`npm test` 校验词典键和插值参数。首页、全部工具和已翻译的法律页面以根路径提供英文版，其余语言使用 `/zh/`、`/ja/`、`/ko/`、`/de/` 和 `/fr/` 前缀。例如英文 Base64 工具是 `/base64/`，中文是 `/zh/base64/`。[网站地图](public/sitemap.xml) 收录这些地址和对应的 `hreflang` 链接。知识库入口为 `/guides/` 和 `/zh/guides/`。

## 术语

工具标题、知识库和帮助文案统一使用以下术语。ISO 8583、DE55、TR-31 等协议名和标识符保留原样。

- 消息解析功能统一称为「报文解析器」。
- KCV 统一称为「密钥校验值」。
- 字节位置统一称为「字节偏移」。

---

## 🌍 部署

HSM Kit 可以部署到任何静态托管服务：

| 平台 | 配置文件 |
|------|----------|
| **Cloudflare Pages** | `wrangler.json`, `public/_headers`, `public/_redirects` |
| **Vercel** | `vercel.json` |
| **Netlify** | `public/_redirects` |

```bash
# 构建后 dist/ 目录可直接部署
npm run build
```

### 搜索发现

- 在构建环境中设置 `BING_SITE_AUTH`，值为 Bing Webmaster Tools 提供的站点验证码。
- Cloudflare Pages 部署完成后，在 GitHub 打开 **Actions → Submit URLs to IndexNow → Run workflow**。URL 留空会提交 sitemap，也可填写一个发生变化的 URL；本地仍可运行 `npm run submit:indexnow`。
- 面向 AI 的资源发布于 [`/llms.txt`](https://hsmkit.com/llms.txt)、[`/ai/tools.json`](https://hsmkit.com/ai/tools.json)，以及每篇指南对应的 `index.md` 地址。

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

### 添加新知识库文章

1. 在 `src/content/guides/en/` 创建 `{slug}.md` 文件（同时在 `zh/` 创建中文版）
2. 更新 `src/data/guides/en.json` 和 `zh.json` 添加元数据
3. 在 `prerender.config.ts` 添加英文和中文路由
4. 运行 `node scripts/update-sitemap-lastmod.js`，将新地址加入网站地图
5. 运行 `npm run build` 验证

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 🔗 相关链接

- 🌐 [在线演示](https://hsmkit.com)
- 📚 [知识库](https://hsmkit.com/guides)
- 📦 [GitHub 仓库](https://github.com/hsm-kit/hsmkit)
- 🐛 [问题反馈](https://github.com/hsm-kit/hsmkit/issues)

---

<div align="center">

**⚠️ 注意**: 本工具适用于测试和开发环境。在生产环境使用前，请确保遵守相关安全规范。

Made with ❤️ by [HSM Kit Team](https://hsmkit.com)

</div>
