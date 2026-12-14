import { auth } from "./auth";
import { shell } from "./shell";
import { dashboard } from "./dashboard";
import { projects } from "./projects";
import { help, templates } from "./library";
import { newApp } from "./new-app";
import { checks } from "./checks";
import { billingApp } from "./billing-app";
import { billingFlow } from "./billing-flow";
import { settings } from "./settings";
import { settingsTeam } from "./settings-team";
import { settingsMore } from "./settings-more";
import { builder } from "./builder";
import { builderChat } from "./builder-chat";
import { builderTabs } from "./builder-tabs";
import { builderData } from "./builder-data";
import { builderDialogs } from "./builder-dialogs";
import { importer } from "./importer";

/** Strings for the signed-in app, merged into `en`. */
export const app = { auth, shell, dashboard, projects, templates, help, newApp, importer, checks, billingApp, billingFlow, settings, settingsTeam, settingsMore, builder, builderChat, builderTabs, builderData, builderDialogs };
