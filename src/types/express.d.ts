import { AuthenticatedUser } from "./auth";

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthenticatedUser; // <-- on ajoute le champ "user" de type "User"
  }
}
