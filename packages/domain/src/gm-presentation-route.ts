export const gmPresentationHash = (id: string) => `#gm-apresentacao/${id}`
export const gmPresentationId = (hash: string) => /^#?gm-apresentacao\/([a-f0-9]{24})$/.exec(hash)?.[1]
