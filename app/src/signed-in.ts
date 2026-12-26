// The only script of the page that Google sends the reader back to (app/build/signed-in-page.ts).
import { keepAnswer } from "@app/platform/identity";
import { PROFILE_ADDRESS } from "./server.ts";

keepAnswer(window, PROFILE_ADDRESS);
