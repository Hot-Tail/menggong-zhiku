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
			customCss: ['./src/custom.css'],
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
