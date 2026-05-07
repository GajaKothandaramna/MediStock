interface ProcessEnv {
  readonly REACT_APP_AI_API_KEY: string;
  readonly REACT_APP_AI_API_URL: string;
}

interface NodeJS {
  readonly env: ProcessEnv;
}