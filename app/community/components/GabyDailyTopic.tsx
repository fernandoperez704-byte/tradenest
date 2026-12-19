import type { DailyMarketTopic } from "@/lib/news/validateDailyMarketBrief";

type GabyDailyTopicProps = {
  topic: DailyMarketTopic;
  displayDate: string;
};

export default function GabyDailyTopic({
  topic,
  displayDate,
}: GabyDailyTopicProps) {
  return (
    <section className="w-full">
      <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
        Gaby&apos;s Daily Topic
      </p>

      <p className="mt-2 text-xs text-zinc-500">
        {displayDate}
      </p>

      <h2 className="mt-4 text-xl font-bold leading-snug text-white">
        {topic.title}
      </h2>

      <p className="mt-4 whitespace-pre-line text-base leading-7 text-zinc-300">
        {topic.explanation}
      </p>


    </section>
  );
}