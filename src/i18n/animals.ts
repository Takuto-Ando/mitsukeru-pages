import { adoptedAnimals } from "../content/adoptedAnimals";
import { photoReviewSummary } from "../content/photoReviewSummaries";
import type { Translation } from "./messages";

type AnimalTranslation = readonly [
  name: Translation,
  firstLine: Translation,
  secondLine: Translation,
];

const animals: Record<string, AnimalTranslation> = {
  meerkat: [
    ["Meerkat", "狐獴"],
    ["It stands on its back legs to keep watch.", "它用后腿站立，警戒四周。"],
    ["It digs burrows and lives with its family.", "它挖洞，和家人一起住。"],
  ],
  giraffe: [
    ["Giraffe", "长颈鹿"],
    ["The giraffe is the tallest land animal.", "长颈鹿是最高的陆地动物。"],
    ["Its long neck helps it spot danger.", "长脖子能帮它发现危险。"],
  ],
  "kyoto-h-cristata": [
    ["Crested Porcupine", "冠豪猪"],
    ["It has many hard quills across its back.", "它的背上长着许多硬刺。"],
    ["It raises its quills to protect itself.", "它竖起硬刺来保护自己。"],
  ],
  "kyoto-g-eremita": [
    ["Northern Bald Ibis", "隐鹮"],
    [
      "It eats insects, snails, and other small animals.",
      "它吃昆虫、蜗牛等小动物。",
    ],
    [
      "It nests with other ibises on high cliffs.",
      "它和同伴一起在高崖上筑巢。",
    ],
  ],
  "kyoto-n-meleagris": [
    ["Helmeted Guineafowl", "珠颈珍珠鸡"],
    ["It may live in flocks of hundreds.", "它们有时成百上千地聚在一起。"],
    ["Both parents look after their chicks.", "爸爸和妈妈都会照顾小鸟。"],
  ],
  "kyoto-p-chilensis": [
    ["Flamingo", "火烈鸟"],
    [
      "It lives near lakes and other shallow waters.",
      "它生活在湖泊等水域附近。",
    ],
    [
      "Its curved bill catches tiny animals in the water.",
      "它用弯弯的喙捕食水里的小动物。",
    ],
  ],
  fennec: [
    ["Fennec Fox", "耳廓狐"],
    ["Its big ears let heat escape.", "大耳朵可以帮它散热。"],
    [
      "Its desert burrow shelters it from heat and cold.",
      "沙漠里的洞穴能帮它避暑御寒。",
    ],
  ],
  hippo: [
    ["Hippopotamus", "河马"],
    ["It rests in or near water during the day.", "白天，它在水里或水边休息。"],
    ["At night it comes ashore to eat grass.", "夜晚，它上岸吃草。"],
  ],
  elephant: [
    ["Asian Elephant", "亚洲象"],
    [
      "It picks up grasses and leaves with its trunk.",
      "它用长鼻子卷起草和树叶。",
    ],
    [
      "It eats 40–50 kilograms of food a day.",
      "它一天要吃 40 到 50 公斤食物。",
    ],
  ],
  tapir: [
    ["South American Tapir", "南美貘"],
    ["It eats leaves, fruit, and water plants.", "它吃树叶、果实和水草。"],
    [
      "It swims well, lifting its nose above the water.",
      "它擅长游泳，会把鼻子伸出水面。",
    ],
  ],
  hyrax: [
    ["Rock Hyrax", "岩蹄兔"],
    [
      "It lives with others in cracks and holes in rocks.",
      "它和同伴一起住在岩缝或洞穴里。",
    ],
    ["It likes to bask in the sun to warm up.", "它喜欢晒太阳取暖。"],
  ],
  mandrill: [
    ["Mandrill", "山魈"],
    [
      "Adults have a red nose and blue cheeks.",
      "长大后，它的鼻子变红，脸颊变蓝。",
    ],
    [
      "Males have red, blue, and purple rumps.",
      "雄性的臀部有红、蓝、紫等颜色。",
    ],
  ],
  gibbon: [
    ["White-handed Gibbon", "白掌长臂猿"],
    ["The fur on its hands and feet is whitish.", "它的手脚末端有白色的毛。"],
    [
      "It swings from branch to branch on long arms.",
      "它用长臂在树枝间荡来荡去。",
    ],
  ],
  lemur: [
    ["Ring-tailed Lemur", "环尾狐猴"],
    [
      "It has a foxlike face and a striped tail.",
      "它的脸像狐狸，尾巴上有条纹。",
    ],
    ["It spreads its arms when it basks in the sun.", "它会张开双臂晒太阳。"],
  ],
  gorilla: [
    ["Western Gorilla", "西部大猩猩"],
    ["It is large but generally gentle.", "它体型很大，性情却很温和。"],
    [
      "Adult males grow silver hair on their backs.",
      "成年雄性的背毛会变成银色。",
    ],
  ],
  capuchin: [
    ["Tufted Capuchin", "黑帽悬猴"],
    ["It can grip things with its long tail.", "它能用长尾巴抓东西。"],
    [
      "Its hands are nimble, and it can use tools.",
      "它的手很灵巧，有时还会使用工具。",
    ],
  ],
  macaque: [
    ["Rhesus Macaque", "恒河猴"],
    [
      "It looks like a Japanese macaque but has a longer tail.",
      "它长得像日本猕猴，但尾巴更长。",
    ],
    [
      "It eats fruit and insects in trees or on the ground.",
      "它在树上或地面吃水果和昆虫。",
    ],
  ],
  badger: [
    ["Japanese Badger", "日本獾"],
    [
      "It digs with the big claws on its front feet.",
      "它用前脚的大爪子在地上挖洞。",
    ],
    [
      "It rests underground by day and comes out at night.",
      "白天它在洞里休息，晚上出来活动。",
    ],
  ],
  bear: [
    ["Asian Black Bear", "亚洲黑熊"],
    ["It eats nuts, fruit, insects, and fish.", "它吃坚果、果实、昆虫和鱼。"],
    [
      "In winter, it sleeps in a rock crevice or hollow tree.",
      "冬天，它在岩洞或树洞里冬眠。",
    ],
  ],
  deer: [
    ["Sika Deer", "日本梅花鹿"],
    ["Its white summer spots disappear in winter.", "身上的白斑会在冬天消失。"],
    [
      "Males shed and regrow their antlers each spring.",
      "雄鹿每年春天脱落旧角，再长新角。",
    ],
  ],
  "bush-dog": [
    ["Bush Dog", "薮犬"],
    [
      "Its short legs help it move through thick plants.",
      "短腿能帮它穿过茂密的草丛。",
    ],
    ["Webbed toes make it a good swimmer.", "脚趾之间有蹼，所以它很会游泳。"],
  ],
  donkey: [
    ["Donkey", "驴"],
    [
      "People have kept donkeys for about 6,000 years.",
      "人们大约在 6000 年前就开始养驴了。",
    ],
    [
      "It is hardy and can live in tough conditions.",
      "它很强壮，能在艰苦的环境中生活。",
    ],
  ],
  goat: [
    ["Goat", "山羊"],
    [
      "Goats are well suited to life in the mountains.",
      "山羊很适合在山里生活。",
    ],
    ["Wide pupils let them see far to each side.", "横向瞳孔让它能看清两侧。"],
  ],
  "kyoto-g-senegalensis": [
    ["Senegal Bushbaby", "塞内加尔婴猴"],
    [
      "This small primate has big eyes and is active at night.",
      "这种小型灵长类眼睛很大，夜间活动。",
    ],
    ["It can jump about two meters.", "小小的它能跳约两米。"],
  ],
  "kyoto-c-didactylus": [
    ["Two-toed Sloth", "二趾树懒"],
    ["It hangs from branches by its long claws.", "它用长爪子倒挂在树枝上。"],
    ["It moves slowly but swims well.", "它动作很慢，却是游泳好手。"],
  ],
  "kyoto-l-lynx": [
    ["Eurasian Lynx", "欧亚猞猁"],
    [
      "Long fur grows beneath its feet in winter.",
      "冬天，它的脚底会长出长毛。",
    ],
    [
      "That helps its feet stay above the snow.",
      "脚底的长毛能防止它陷进雪里。",
    ],
  ],
  "kyoto-p-bengalensis": [
    ["Tsushima Leopard Cat", "对马豹猫"],
    [
      "This wild cat lives on Tsushima in Nagasaki.",
      "这种野猫只生活在长崎县的对马岛。",
    ],
    [
      "Its numbers are falling as it loses habitat.",
      "由于栖息地减少，它的数量也在下降。",
    ],
  ],
  "kyoto-serval": [
    ["Serval", "薮猫"],
    ["This cat has long, slim legs and large ears.", "它的腿细长，耳朵很大。"],
    [
      "It runs fast and is good at jumping and climbing.",
      "它跑得很快，也擅长跳跃和爬树。",
    ],
  ],
  "kyoto-p-giganteus": [
    ["Indian Flying Fox", "印度狐蝠"],
    ["Its wings can span as much as 1.5 meters.", "它展开翅膀可达 1.5 米。"],
    [
      "It hangs in trees by day and looks for fruit at night.",
      "它白天倒挂在树上，晚上寻找果实。",
    ],
  ],
  "kyoto-a-fulgens": [
    ["Red Panda", "小熊猫"],
    ["It often eats bamboo leaves and shoots.", "它喜欢吃竹叶和竹笋。"],
    ["It climbs well and often naps in trees.", "它擅长爬树，经常在树上打盹。"],
  ],
};

export const animalMessages: Record<string, Translation> = {};
for (const { id, name, description } of adoptedAnimals) {
  const entry = animals[id];
  if (!entry) continue;
  const [nameTranslation, ...lines] = entry;
  animalMessages[name] = nameTranslation;
  for (const source of [description, photoReviewSummary(id)]) {
    source?.split("\n").forEach((line, index) => {
      if (lines[index]) animalMessages[line] = lines[index];
    });
  }
}
