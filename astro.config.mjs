import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

export default defineConfig({
  devToolbar: { enabled: false },
  integrations: [mdx()],
  // Vite's dependency bundling moves the script away from its .wasm file.
  vite: { optimizeDeps: { exclude: ['@mujoco/mujoco'] } },
  markdown: {
    syntaxHighlight: false,
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
  },
});
