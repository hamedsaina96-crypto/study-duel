import handler from "vinext/server/fetch-handler";
import { fetchQuizNinja } from "../quiz-ninja/worker.js";
export { StudyRoom } from "../study-room";
export { NinjaRoom } from "../quiz-ninja/worker.js";

export default {
  fetch(request: Request, env: any, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname === "/quiz-ninja" || url.pathname.startsWith("/quiz-ninja/")) {
      url.pathname = url.pathname.slice("/quiz-ninja".length) || "/";
      return fetchQuizNinja(new Request(url.toString(), request), env);
    }
    return handler.fetch(request, env, ctx);
  },
};
