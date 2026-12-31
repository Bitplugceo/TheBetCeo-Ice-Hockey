/* PART of index.html. */
/* LOCKED INPUT ihBookmakerSwapParsedTeamFields: owner order, do not change. */
function ihBookmakerSwapParsedTeamFields(parsed) {
  Object.keys(parsed || {}).forEach(function (name) {
    var item = parsed[name];
    if (item && item.field) item.field = ihBookmakerSwapTeamField(item.field);
  });
  return parsed;
}
/* END LOCKED INPUT */

























