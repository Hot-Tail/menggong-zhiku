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
			description: '只发实测过的：AI 趋势关联分析、AI 切身实测项目、生活实感与纠偏。要想安逸先 AI。',
			components: {
				Footer: './src/components/Footer.astro',
				SiteTitle: './src/components/SiteTitle.astro',
				ThemeSelect: './src/components/ThemeToggle.astro',
			},
			sidebar: [
				{ label: 'AI 雷达', items: [{ autogenerate: { directory: 'radar' } }] },
				{ label: 'AI 实测', items: [{ autogenerate: { directory: 'projects' } }] },
			],
		}),
	],
});
