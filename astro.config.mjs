// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	site: 'https://hottail.cn',
	integrations: [
		starlight({
			title: '孟工智库',
			locales: {
				root: {
					label: '简体中文',
					lang: 'zh-CN',
				},
			},
			customCss: ['./src/custom.css', './src/styles/watermark.css'], // watermark 独立挂载（@import 在 customCss 单文件处理中不内联，12-06 实证内页丢失）
			head: [
				// 51la 访问统计（全站内页；id/ck 见 51la V6 应用「孟工智库」）
				{
					tag: 'script',
					attrs: { charset: 'UTF-8', id: 'LA_COLLECT', src: 'https://sdk.51.la/js-sdk-pro.min.js' },
				},
				{ tag: 'script', content: 'LA.init({id:"3S3DPhq42QU184H",ck:"3S3DPhq42QU184H"});' },
			],
			description: '从业 18 年的 IT 工程师，实操过程与选型判断记录。',
			components: {
				Footer: './src/components/Footer.astro',
				SiteTitle: './src/components/SiteTitle.astro',
				ThemeSelect: './src/components/ThemeToggle.astro',
			},
			sidebar: [
				{ label: '信号简评', items: [{ autogenerate: { directory: 'radar' } }] },
				{ label: '改造实录', items: [{ autogenerate: { directory: 'projects' } }] },
			],
		}),
	],
});
