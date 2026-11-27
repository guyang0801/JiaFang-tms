// 角色 S6 逐屏截图（真实后端 + 真实数据）
import { createRequire } from 'node:module'
const require = createRequire('c:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/node_modules/')
const { chromium } = require('playwright-core')

const base = 'http://localhost:81'
const dir = 'c:/工作文件/15-天枢甲方TMS2026/MD文档/01-系统管理/04-角色管理/测试证据/角色管理/'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(60000)

await page.goto(base + '/login', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('input[placeholder="请输入分公司编码"]')
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForURL(u => !String(u).includes('/login'), { timeout: 60000 })
await page.goto(base + '/system/role', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('button:has-text("新增角色")')
await page.waitForTimeout(1500)
await page.screenshot({ path: dir + '01-角色列表页-真实数据与操作人列.png' })

// 更多菜单（删除红字）
const moreBtn = page.locator('tr', { hasText: '分公司管理员' }).first().locator('button:has-text("更多")')
await moreBtn.click()
await page.waitForSelector('.el-dropdown-menu:visible')
await page.waitForTimeout(600)
await page.screenshot({ path: dir + '02-更多菜单-删除红字.png' })
await page.keyboard.press('Escape')
await page.waitForTimeout(500)

// 新增抽屉空提交校验
await page.click('button:has-text("新增角色")')
await page.waitForSelector('.el-drawer:visible')
await page.waitForTimeout(800)
await page.locator('.el-drawer:visible button:has-text("确 定")').last().click()
await page.waitForSelector('.el-form-item__error')
await page.waitForTimeout(600)
await page.screenshot({ path: dir + '03-新增抽屉-空提交校验拦截.png' })
await page.locator('.el-drawer:visible button:has-text("取 消")').last().click()
await page.waitForTimeout(1000)

// 功能权限抽屉
await page.locator('tr', { hasText: '分公司管理员' }).first().locator('button:has-text("功能权限")').click()
await page.waitForSelector('.el-tree')
await page.waitForTimeout(1200)
await page.screenshot({ path: dir + '04-功能权限抽屉-真实菜单树.png' })
await page.keyboard.press('Escape')
await page.waitForTimeout(800)

// 数据权限抽屉
await page.locator('tr', { hasText: '分公司管理员' }).first().locator('button:has-text("数据权限")').click()
await page.waitForSelector('.el-drawer:visible .el-tree')
await page.waitForTimeout(1200)
await page.screenshot({ path: dir + '05-数据权限抽屉.png' })
await page.keyboard.press('Escape')
await page.waitForTimeout(800)

// 详情抽屉（操作日志待接入占位）
await page.locator('button.role-name-link', { hasText: '超级管理员' }).click()
await page.waitForSelector('.el-drawer:visible .detail-section')
await page.waitForTimeout(1200)
await page.screenshot({ path: dir + '06-详情抽屉-功能权限页签.png' })
await page.locator('.el-drawer:visible .el-tabs__item:has-text("操作日志")').click()
await page.waitForTimeout(1000)
await page.screenshot({ path: dir + '07-详情抽屉-操作日志待接入占位.png' })
await page.keyboard.press('Escape')
await page.waitForTimeout(800)

// 成员抽屉（分公司管理员，真实成员 + 勾选列 + 批量移除）
await page.keyboard.press('Escape') // 兜底关残留抽屉
await page.waitForTimeout(1000)
await page.locator('tr', { hasText: '分公司管理员' }).first().locator('button:has-text("更多")').click()
await page.waitForSelector('.el-dropdown-menu:visible')
await page.waitForTimeout(400)
const memberItem = page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item:has-text("成员")').first()
if (await memberItem.count() === 0) {
  // 菜单未开则重开一次
  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)
  await page.locator('tr', { hasText: '分公司管理员' }).first().locator('button:has-text("更多")').click()
  await page.waitForSelector('.el-dropdown-menu:visible')
}
await page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item:has-text("成员")').first().click()
await page.waitForSelector('.el-drawer:visible .member-table')
await page.waitForTimeout(1200)
await page.screenshot({ path: dir + '08-成员抽屉-真实成员勾选列批量移除.png' })

// 用户选择器（组合搜索）+ 高级搜索抽屉
await page.locator('.el-drawer:visible button:has-text("选择用户")').click()
await page.waitForSelector('.el-drawer:visible .tn-user-picker')
await page.waitForTimeout(1000)
await page.screenshot({ path: dir + '09-用户选择器-组合搜索.png' })
await page.locator('button:has-text("高级搜索")').last().click()
await page.waitForTimeout(1200)
await page.screenshot({ path: dir + '10-选择器高级搜索抽屉.png' })
await page.keyboard.press('Escape')
await page.waitForTimeout(500)
await page.keyboard.press('Escape')
await page.waitForTimeout(500)
await page.keyboard.press('Escape')
console.log('截图完成')
await browser.close()
process.exit(0)
