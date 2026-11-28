// A round top for the axis: 1, 2, 2.5, 5, 10 times a power of ten, at or above the largest value (4 gridlines)
export const niceMax = (value) => {
    if (value <= 4) {
        return 4;
    }
    const step = value / 4;
    const power = 10 ** Math.floor(Math.log10(step));
    const nice = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= step);
    return nice * 4;
};
