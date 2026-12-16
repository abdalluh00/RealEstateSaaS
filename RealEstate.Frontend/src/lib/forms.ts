// an empty input becomes undefined instead of NaN
export const optionalNumber = {
    setValueAs: (v: string) => (v === '' || v == null ? undefined : Number(v))
}