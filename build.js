#!/usr/bin/env node
"use strict";

/**
 * Build script for VIEW application.
 * Runs vite build with proper configuration.
 * 
 * This script ensures the build runs correctly in both local and Vercel environments.
 * 
 * @version 1.0.0
 */

import { build } from 'vite';
import path from 'path';

async function buildApp() {
  // Set NODE_ENV to production for build
  process.env.NODE_ENV = 'production';

  // Verify vite is available
  try {
    await import('vite');
  } catch (e) {
    console.error('Vite not found. Please run: npm install');
    process.exit(1);
  }

  // Run vite build
  try {
    await build({
      // Use the project's vite.config.ts
      root: process.cwd(),
      envDir: path.resolve(process.cwd(), '../.env'),
      logLevel: 'info',
      // Ensure proper entry point
      build: {
        outDir: 'dist',
        target: 'es2020',
        sourcemap: true,
      },
      plugins: [],
      resolve: {
        alias: {
          '@': path.resolve(process.cwd(), './src'),
        },
      },
    });
    console.log('Build complete: public -> dist');
    process.exit(0);
  } catch (e) {
    console.error('Build error:', e.message);
    process.exit(1);
  }
}

buildApp();