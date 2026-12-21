export const useHomeSlides = () => {
  const { locale } = useI18n();
  return useAsyncData(`home-slides:${locale.value}`, async () => {
    const docs = await queryCollection('homeSlides').where('path', 'LIKE', `/${locale.value}/home/slides/%`).all();
    return sortByStem(docs).map((doc) => ({
      kind: doc.kind,
      name: doc.title,
      text: doc.description,
      to: doc.link,
      image: doc.image,
    }));
  }, { default: () => [] });
};
