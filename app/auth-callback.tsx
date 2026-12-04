import { Redirect } from "expo-router";
import * as WebBrowser from "expo-web-browser";

// Google/Apple send the browser back here. On the web this closes the sign-in pop-up and hands the
// result to the login screen; on a phone the login screen already caught it, so just go to the games.
WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackRoute() {
  return <Redirect href="/home" />;
}
