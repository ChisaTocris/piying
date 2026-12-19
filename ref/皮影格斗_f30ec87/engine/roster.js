// =============================================================
// 人物名单：每个人物文件调用 Roster.add({...}) 把自己登记进来。
// 加人物 = 在 content/characters/ 加一个文件，再在 index.html 的名单里加一行。
// =============================================================
const Roster = {
  list: [],
  add(def) {
    this.list.push(def);
    Puppet.preload(def);                                     // 试着加载部件图片
    if (typeof Ultimate !== 'undefined') Ultimate.probe(def); // 试着找大招视频
    return def;
  },
  get(id) { return this.list.find(d => d.id === id); },
};
