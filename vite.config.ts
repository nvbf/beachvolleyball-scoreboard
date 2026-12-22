import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'
import { firebaseConfigFor } from './src/firebase/firebase-projects'

// Fail the build, not the website, if the Firebase settings are missing.
firebaseConfigFor(process.env.VITE_FIREBASE_DATABASE)

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), svgr()],
  // define: {
  //   'process.env': process.env
  // },
})
