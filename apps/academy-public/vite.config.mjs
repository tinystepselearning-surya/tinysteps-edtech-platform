import {defineConfig} from 'vite';
import {ilpPublicBundleGuard} from '../../scripts/ilp-public-bundle-guard.mjs';
export default defineConfig({plugins:[ilpPublicBundleGuard()]});
