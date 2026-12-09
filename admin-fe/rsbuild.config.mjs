import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import tailwindcss from 'tailwindcss';
import { pluginSass } from '@rsbuild/plugin-sass';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  plugins: [pluginReact(), pluginSass()],
  server: {
    port: 10005,
    open: false,
  },
  output: {
    path: 'dist',
    publicPath: '/',
  },
  html: {
    tags: [
      {
        tag: 'link',
        attrs: {
          rel: 'preconnect',
          href: 'https://fonts.googleapis.com',
        },
      },
      {
        tag: 'link',
        attrs: {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
      },
      {
        tag: 'link',
        attrs: {
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;700&display=swap',
          rel: 'stylesheet',
        },
      },
    ],
  },
  source: {
    alias: {
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
    },
  },
  performance: {
    chunkSplit: {
      strategy: 'split-by-module',
      minSize: 20000,
      maxSize: 1000000,
    },
  },
  build: {
    minify: 'terser',
    target: 'esnext',
    outDir: 'dist',
    sourcemap: true,
  },
  tools: {
    terser: {
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
      },
    },
    postcss: {
      postcssOptions: {
        plugins: [
          tailwindcss({
            content: ['./src/**/*.{html,js,ts,jsx,tsx}'],
            // ...other options
          }),
        ],
      },
    },
  },
  module: {
    rules: [
      {
        test: /\.css$/,
        use: ['postcss-loader'],
        type: 'css',
      },
    ],
  },
});
