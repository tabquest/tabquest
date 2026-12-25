// Vite fills in import.meta.env; Jest runs plain CommonJS and cannot parse it.
module.exports = ({ types: t }) => ({
  visitor: {
    MetaProperty: (path) => path.replaceWith(t.objectExpression([t.objectProperty(t.identifier('env'), t.identifier('process.env'))])),
  },
});
