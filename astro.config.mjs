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
			// 页内目录入左导航树（2026-12-16 孟工定案）：把右栏 starlight-toc 移到左树当前文章项下，
			// details 可收起（默认展开）；滚动高亮逻辑绑在 starlight-toc 元素自身，移动后照常工作。
			// 右栏容器由 custom.css ⑤ 段隐藏。非 Starlight 官方能力，升级时 DOM 变了需回归本段+⑤段。
			{
				tag: 'script',
				content: `(function(){function mToc(){var p=document.querySelector('.right-sidebar-panel');var t=p&&p.querySelector('starlight-toc');var c=document.querySelector('nav.sidebar a[aria-current="page"]');if(!t||!c)return;var li=c.closest('li');var nav=t.querySelector('nav');if(!li||!nav)return;var f=nav.querySelector('li a[href="#_top"]');if(f)f.closest('li').remove();var d=document.createElement('details');d.className='sl-toc-inline';d.open=true;var s=document.createElement('summary');var h=nav.querySelector('h2');s.id='starlight__on-this-page';s.textContent=h?h.textContent:'\u672c\u9875\u5185\u5bb9';if(h)h.remove();d.appendChild(s);d.appendChild(nav);li.appendChild(d);}if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',mToc);}else{mToc();}})();`,
			},
			],
			description: '从业 18 年的 IT 工程师，实操过程与选型判断记录。',
			components: {
				PageTitle: './src/components/PageTitle.astro',
				Footer: './src/components/Footer.astro',
				SiteTitle: './src/components/SiteTitle.astro',
				ThemeSelect: './src/components/ThemeToggle.astro',
			},
			sidebar: [
				{ label: '热点判读', items: [{ autogenerate: { directory: 'radar' } }] },
				{ label: '改造实录', items: [{ autogenerate: { directory: 'projects' } }] },
			],
		}),
	],
});
