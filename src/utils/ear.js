export const calculateEAR = (landmarks) => {
    const distance = (p1, p2) => {
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        return Math.sqrt(dx * dx + dy * dy);
    };

    const vertical1 = distance(landmarks[160], landmarks[144]);
    const vertical2 = distance(landmarks[158], landmarks[153]);
    const horizontal = distance(landmarks[33], landmarks[133]);

    return (vertical1 + vertical2) / (2 * horizontal);
};
