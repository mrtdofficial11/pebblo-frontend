/**
 * All data access goes through these services. Components never call fetch or
 * read mock data directly. Each service exports an interface plus a mock
 * implementation; swap the implementation when the real API is ready
 * (VITE_USE_MOCKS=false).
 */
export * from "./marketing.service";
export * from "./auth.service";
export * from "./project.service";
export * from "./workspace.service";
export * from "./builder.service";
export * from "./workspace-tools.service";
export * from "./scan.service";
export * from "./fix.service";
export * from "./import.service";
export * from "./billing.service";
export * from "./checkout.service";
export * from "./settings.service";
export * from "./help.service";
export * from "./rescan.service";
export * from "./quick-check.service";
export * from "./assets.service";
export * from "./status.service";
