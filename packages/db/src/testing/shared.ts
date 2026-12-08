export const TEMPLATE_DATABASE = 'openxpress_template';

export interface TestServer {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password: string;
  /** Database used to create and drop the test databases. */
  readonly adminDatabase: string;
}

declare module 'vitest' {
  export interface ProvidedContext {
    testDatabaseServer: TestServer;
  }
}
