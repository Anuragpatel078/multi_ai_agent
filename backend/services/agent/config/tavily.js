import { TavilySearch } from "@langchain/tavily";
export const searchtool = process.env.TAVILY_API_KEY ? new TavilySearch({
  maxResults: 5,
  topic: "general",
  includeImages:true

}) : null;
