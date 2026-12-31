/* PART of index.html. */
        try {
          const msgPart = row.line.substring(0, jsonSplit);
          const jsonPart = row.line.substring(jsonSplit + 3);
          const parsed = JSON.parse(jsonPart);
          return msgPart + "\n" + JSON.stringify(parsed, null, 2);
        } catch (e) {
          return row.line;
        }
      }
      return row.line;
    });
}
