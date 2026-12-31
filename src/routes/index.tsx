import { createFileRoute } from "@tanstack/react-router";
import { LoveExperience } from "@/components/love/LoveExperience";

const title = "Love in 60 Languages: a portrait made of words";
const description = "Turn a photograph into a portrait written entirely with “I love you” in sixty languages.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoveExperience,
});
