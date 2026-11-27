# 禾丰甲方 TMS · 项目资料库导航

> 给人看的入口：打开 `HTML文档/导航脑图.html`，逐层点开即可评审所有正式文档（无需懂 Markdown/git）。
> **md 正本统一在 `MD文档/` 区**；HTML 镜像由脚本生成、禁止手改；本文件只讲"东西放哪、谁能改"。

## 当前阶段

greenfield 已完成 **P0~P8 系统级规划**（整个系统从零起的顶层设计），尚未进入菜单级 S2~S7。
所以 `MD文档/` 下现在只有 `00-系统级规划/`；**没有菜单五类目录**（00-总览 / 01-产品需求 / 03-开发设计 / 04-测试 / 05-决策记录）——它们要等第一个菜单进 S2 时才会创建，不是缺失。

## 目录说明

| 目录 | 性质 | 能否直接改 | 说明 |
|---|---|---|---|
| `MD文档/` | **唯一 md 正本区** | md 可改，改后需重渲染 | 菜单五类目录 + 系统级规划都在这里 |
| `MD文档/00-系统级规划/` | 正式正本（9 份中文 md + `registries/*.yaml` 机器真相源） | md 可改，改后需重渲染 | 系统级设计，有 P0~P8 门禁和版本记录表；HTML 镜像在 `HTML文档/00-系统级规划/` |
| `禾丰客户需求/` | 输入素材区（`paths.source_materials`） | 只读参考 | 客户原始资料 + 45 份早期 AI 草稿 PRD，保留来源命名，**不是正本**，不渲染不进脑图；详见该目录 `README.md` |
| `HTML文档/` | 给人看的阅览区（`paths.html_zone`） | **禁手改** | `导航脑图.html` 是全库入口；只含 md 的 HTML 镜像，机器文件（json/yaml/config）不进脑图 |
| `tms-frontend/`、`tms-backend/`、`_frameworks/` | 代码仓（自有仓 + 拉取的芋道框架） | 按代码规范 | 不是文档正本，不进脑图 |
| `.workbuddy/` | 状态机 / 门禁报告 / 草稿区 | 机器生成 | `workflow_state.json` 记阶段与产物路径 |

## 命名约定（DOC-001 v2.14）

- **文档正本**：菜单级中文名带菜单身份，如 `产品需求-租户管理.md`、`测试用例-租户管理.md`；模块公共区保留 `总览.md`、`决策记录.md` 固定名；版本号写在文件内的版本记录表，不写进文件名。
- **机器真相源保留英文**：`contract-<菜单>.yaml`（如 `contract-订单管理.yaml`）、`cases.json`、`dependency-graph.yaml`、`project.config.yaml`。这些是脚本按名读取的接口，不是给人看的文档。
- **输入素材**：保留客户原始文件名（允许编号/日期/客户原名），不进正本对账。

## 常用命令

```bash
# 改完任何正本 md 后，同一轮内重渲染（幂等）
python <技能包>/scripts/delivery/build_nav_map.py --config project.config.yaml --full

# S7 交付前零写入核验
python <技能包>/scripts/delivery/build_nav_map.py --config project.config.yaml --verify
node <技能包>/scripts/gates/doc_layout_gate.mjs --config project.config.yaml --reader
```
