// The detail endpoint returns Arabic labels, but the edit form needs the raw
// enum keys. These strings must match the backend's ToArabicString() exactly,
// including the spelling "غير مفروشه".
export const PurposeFromLabel: Record<string, string> = {
    'للإيجار':          'ForRent',
    'للبيع':            'ForSale',
    'للبيع أو للايجار': 'ForRentAndSale'
}

export const FurnishedFromLabel: Record<string, string> = {
    'مفروشة':     'FullyFurnished',
    'غير مفروشه': 'Unfurnished',
    'نصف مفروشة': 'SemiFurnished'
}

export const FacingFromLabel: Record<string, string> = {
    'شمال': 'North',       'جنوب': 'South',
    'شرق': 'East',         'غرب': 'West',
    'شمال شرق': 'NorthEast', 'شمال غرب': 'NorthWest',
    'جنوب شرق': 'SouthEast', 'جنوب غرب': 'SouthWest'
}