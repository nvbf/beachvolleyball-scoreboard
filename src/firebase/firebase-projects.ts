import { FirebaseOptions } from "firebase/app";

const sandbox: FirebaseOptions = {
  apiKey: "AIzaSyDiFCbMXhIzCNLLt9yj9TDlSc2dHDycGKA",
  authDomain: "scoreboard-sandbox-fc7ac.firebaseapp.com",
  projectId: "scoreboard-sandbox-fc7ac",
  storageBucket: "scoreboard-sandbox-fc7ac.appspot.com",
  messagingSenderId: "250510473364",
  appId: "1:250510473364:web:949028b386fe4ac2da9c81",
};

const production: FirebaseOptions = {
  // From `firebase apps:sdkconfig WEB --project osvb-scoreboard`
  apiKey: "",
  authDomain: "osvb-scoreboard.firebaseapp.com",
  projectId: "osvb-scoreboard",
  appId: "",
};

/**
 * Users and data live in the same project, so the database decides both.
 * Beta and prod use scoreboard-prod; everything else uses the sandbox project.
 */
export function firebaseConfigFor(database: string | undefined): FirebaseOptions {
  const config = database === "scoreboard-prod" ? production : sandbox;
  if (!config.apiKey || !config.appId) {
    throw new Error(`Firebase web app settings are missing for ${config.projectId}`);
  }
  return config;
}
