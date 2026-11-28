const researchProjects = {
  pi05: {
    name: "π0.5 · OpenPI",
    credit: "Physical Intelligence",
    paper: "https://arxiv.org/abs/2504.16054",
    site: "https://www.pi.website/blog/pi05",
    code: "https://github.com/Physical-Intelligence/openpi",
  },
  grDexter: {
    name: "GR-Dexter",
    credit: "ByteDance Seed",
    paper: "https://arxiv.org/abs/2512.24210",
    site: "https://byte-dexter.github.io/gr-dexter/",
  },
  trex: {
    name: "T-Rex",
    credit: "Niu et al.",
    paper: "https://arxiv.org/abs/2606.17055",
    site: "https://tactile-reactive-dexterous.github.io/",
  },
  vitac: {
    name: "3D-ViTac",
    credit: "Huang et al.",
    paper: "https://arxiv.org/abs/2410.24091",
    site: "https://binghao-huang.github.io/3D-ViTac/",
  },
  force: {
    name: "ForceVLA",
    credit: "Yu et al.",
    paper: "https://arxiv.org/abs/2505.22159",
    site: "https://sites.google.com/view/forcevla2025",
  },
  force2: {
    name: "ForceVLA2",
    credit: "Li et al.",
    paper: "https://arxiv.org/abs/2603.15169",
    site: "https://sites.google.com/view/force-vla2/home",
  },
  groot: {
    name: "GR00T 2",
    credit: "NVIDIA",
    paper: "https://research.nvidia.com/labs/gear/gr00t-2/assets/gr00t2_whitepaper.pdf",
    site: "https://research.nvidia.com/labs/gear/gr00t-2/",
  },
  htd: {
    name: "Humanoid Touch Dream",
    credit: "Niu et al.",
    paper: "https://arxiv.org/abs/2604.13015",
    site: "https://humanoid-touch-dream.github.io/",
  },
};

const piMedia = "https://website.pi-asset.com/pi0_5/";
const trexMedia = "https://huggingface.co/datasets/Beakerman0101/trex-visualizer/resolve/main/task_demos_speed/";
const grootMedia = "https://research.nvidia.com/labs/gear/gr00t-2/assets/";
const htdMedia = "https://humanoid-touch-dream.github.io/videos/";
const vitacMedia = "https://binghao-huang.github.io/3D-ViTac/video/";

const researchDemos = [
  {
    project: "trex", categories: ["tactile"],
    zh: "用指尖翻书", en: "Turning a page with a fingertip",
    video: trexMedia + "flip_page_3_final_5x.mp4",
  },
  {
    project: "pi05", categories: ["gripper"],
    zh: "整理陌生卧室", en: "Tidying an unseen bedroom",
    video: piMedia + "long_horizon/processed_5xspeed_maybe_best_fully_autonomous_bedroom_lowres.mp4",
  },
  {
    project: "force", categories: ["force"],
    zh: "插入 USB 闪存盘", en: "Inserting a USB drive",
    drive: "15thmviR25xZu9ku2HFsngUzZjB-ryaMM",
  },
  {
    project: "pi05", categories: ["gripper"],
    zh: "整理厨房餐具", en: "Putting away dishes in a new kitchen",
    video: piMedia + "long_horizon/processed_10xspeed_warehouse_fullkitchen_item_dishes_item_subtask_lowres.mp4",
  },
  {
    project: "pi05", categories: ["gripper"],
    zh: "应对人为干扰的衣物整理", en: "Handling interruptions during laundry cleanup",
    video: piMedia + "processed_messing_with_robot/processed_10xspeed_2xmessing_long_laundry_human_perturbation_lowres.mp4",
  },
  {
    project: "grDexter", categories: ["dexterous"],
    zh: "双灵巧手长程操作集锦", en: "Long-horizon bimanual dexterity reel",
    video: "https://byte-dexter.github.io/gr-dexter/_astro/tech_report_1080p.e65BwwQ2.mp4",
  },
  {
    project: "groot", categories: ["dexterous"],
    zh: "双手制备早餐", en: "Preparing breakfast with two dexterous hands",
    video: grootMedia + "video/dexumi_breakfast_robot.mp4",
    poster: grootMedia + "poster/dexumi_breakfast_robot.jpg",
  },
  {
    project: "groot", categories: ["dexterous"],
    zh: "划火柴点灯", en: "Striking a match to light a lamp",
    video: grootMedia + "video/dexumi_strike_robot.mp4",
    poster: grootMedia + "poster/dexumi_strike_robot.jpg",
  },
  {
    project: "trex", categories: ["tactile"],
    zh: "夹取并转移鸡蛋", en: "Picking up and transferring an egg",
    video: trexMedia + "transfer_egg_1_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile"],
    zh: "双手配合擦盘子", en: "Holding and wiping a plate",
    video: trexMedia + "wipe_plate_2_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile"],
    zh: "把牙膏挤到牙刷上", en: "Applying toothpaste to a toothbrush",
    video: trexMedia + "apply_toothpaste_2_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile"],
    zh: "分离叠放的杯子", en: "Separating nested cups",
    video: trexMedia + "split_cup_2_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile", "dexterous"],
    zh: "翻看并分类麻将牌", en: "Turning over and sorting a mahjong tile",
    video: trexMedia + "sort_mahjong_1_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile", "dexterous"],
    zh: "双手配合用钥匙开锁", en: "Unlocking a lock with two hands",
    video: trexMedia + "open_lock_1_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile"],
    zh: "双手操作滴管与烧杯", en: "Handling a dropper and beaker",
    video: trexMedia + "acid_base_1_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile", "dexterous"],
    zh: "从卡套中抽出一张卡", en: "Extracting a single card from a case",
    video: trexMedia + "extract_card_1_final_5x.mp4",
  },
  {
    project: "trex", categories: ["tactile", "dexterous"],
    zh: "双手安装灯泡", en: "Screwing in a light bulb",
    video: trexMedia + "screw_lightbulb_1_final_5x.mp4",
  },
  {
    project: "vitac", categories: ["tactile"],
    zh: "抓取鸡蛋放入蒸蛋器", en: "Grasping an egg for steaming",
    video: vitacMedia + "egg%20merge%20demo2.mp4",
  },
  {
    project: "vitac", categories: ["tactile"],
    zh: "抓取葡萄并装盘", en: "Grasping and plating grapes",
    video: vitacMedia + "fruit%20merge.mp4",
  },
  {
    project: "vitac", categories: ["tactile"],
    zh: "调整并插入内六角扳手", en: "Reorienting and inserting a hex key",
    video: vitacMedia + "hex%20merge.mp4",
  },
  {
    project: "vitac", categories: ["tactile"],
    zh: "用勺子把煎蛋盛到面包上", en: "Serving a fried egg onto bread",
    video: vitacMedia + "serving%20merge.mp4",
  },
  {
    project: "force", categories: ["force"],
    zh: "插入电源插头", en: "Inserting a power plug",
    drive: "1tWyUzHDIAzM0hiPxgw3WH9k5gAIPcAG1",
  },
  {
    project: "force", categories: ["force"],
    zh: "给黄瓜削皮", en: "Peeling a cucumber",
    drive: "1FB5etPM8dOFLlqYQWb9pF33wtQbiqOY0",
  },
  {
    project: "force", categories: ["force"],
    zh: "保持接触擦白板", en: "Wiping a whiteboard while maintaining contact",
    drive: "12QzHkRto6nYcx9wF3gh2LpDugJeEpczV",
  },
  {
    project: "force", categories: ["force"],
    zh: "按压泵瓶", en: "Pressing a pump bottle",
    drive: "1DtT40LObfNLzOq9l0swfE5c5jMjMDhnZ",
  },
  {
    project: "force2", categories: ["force"],
    zh: "擦拭花瓶（数据集示范）", en: "Wiping a vase (dataset demonstration)",
    drive: "1dgWpqAIRQyxqWRtFumNQbg1OASLTepRh",
  },
  {
    project: "force2", categories: ["force"],
    zh: "组装齿轮（数据集示范）", en: "Assembling gears (dataset demonstration)",
    drive: "17f54pSWSN7SwH06_jYsaWq2Sc8SAmLRT",
  },
  {
    project: "groot", categories: ["humanoid"],
    zh: "Unitree G1 盛取并递送爆米花", en: "Unitree G1 serving and delivering popcorn",
    video: grootMedia + "video/g1_popcorn_delivery.mp4",
    poster: grootMedia + "poster/g1_popcorn_delivery.jpg",
  },
  {
    project: "htd", categories: ["humanoid", "tactile"],
    zh: "人形机器人折毛巾", en: "Humanoid towel folding",
    video: htdMedia + "towel/towel_normal.mp4",
  },
  {
    project: "htd", categories: ["humanoid", "tactile"],
    zh: "人形机器人插接 T 形工件", en: "Humanoid T-shaped peg insertion",
    video: htdMedia + "insert_t/insert_t_right_10_suc.mp4",
  },
];
