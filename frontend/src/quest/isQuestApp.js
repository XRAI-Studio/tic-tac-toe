/** True inside the headset app from Meta's store, which opens this site at ?app=quest. */
export const isQuestApp = () => new URLSearchParams(window.location.search).get("app") === "quest";
