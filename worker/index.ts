import handler from "vinext/server/fetch-handler";
export { StudyRoom } from "../study-room";

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return handler.fetch(request, env, ctx);
  },
};
