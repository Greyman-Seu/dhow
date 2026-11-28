// Force and compliance work from Shuran Song and collaborators.
const songAliases = ["Shuran Song", "Song Shuran", "宋舒然", "REALab", "REAL@Stanford"];
const acpMedia = "https://adaptive-compliance.github.io/videos/";
const crDaggerMedia = "https://compliant-residual-dagger.github.io/videos/";
const umiFtMedia = "https://umi-ft.github.io/static/videos/";
const minimalistMedia = "https://minimalist-compliance-control.github.io/static/videos/";
const museMedia = "https://jadenvc.github.io/multisensory-continual-learning/assets/web/";

Object.assign(researchProjects, {
  adaptiveCompliance: {
    name: "ACP",
    credit: "Stanford REALab · Toyota Research Institute",
    paperTitle: "Adaptive Compliance Policy: Learning Approximate Compliance for Diffusion Guided Control",
    site: "https://adaptive-compliance.github.io/",
    paper: "https://arxiv.org/abs/2410.09309",
    code: "https://github.com/yifan-hou/adaptive_compliance_policy",
    aliases: [...songAliases, "Yifan Hou", "Adaptive Compliance Policy", "自适应柔顺控制"],
  },
  crDagger: {
    name: "CR-DAgger",
    credit: "Stanford REALab",
    paperTitle: "Compliant Residual DAgger: Improving Real-World Contact-Rich Manipulation with Human Corrections",
    site: "https://compliant-residual-dagger.github.io/",
    paper: "https://arxiv.org/abs/2506.16685",
    aliases: [...songAliases, "Xiaomeng Xu", "Yifan Hou", "Compliant Residual DAgger", "柔顺残差"],
  },
  umiFt: {
    name: "UMI-FT",
    credit: "Stanford REALab · Biomimetics and Dexterous Manipulation Lab",
    paperTitle: "In-the-Wild Compliant Manipulation with UMI-FT",
    site: "https://umi-ft.github.io/",
    paper: "https://arxiv.org/abs/2601.09988",
    aliases: [...songAliases, "Hojung Choi", "Yifan Hou", "CoinFT", "指端六轴力"],
  },
  museForce: {
    name: "MuSe",
    credit: "Stanford REALab · Biomimetics and Dexterous Manipulation Lab",
    paperTitle: "Multisensory Continual Learning: Adapting Pretrained Visuomotor Policies to Force",
    site: "https://jadenvc.github.io/multisensory-continual-learning/",
    paper: "https://arxiv.org/abs/2606.30988",
    aliases: [...songAliases, "Jaden Clark", "MultiSensory World Model", "多感官持续学习", "CoinFT"],
  },
  minimalistCompliance: {
    name: "Minimalist Compliance Control",
    credit: "Stanford REALab · Movement Lab",
    site: "https://minimalist-compliance-control.github.io/",
    paper: "https://arxiv.org/abs/2603.00913",
    code: "https://github.com/real-stanford/minimalist_compliance_control",
    aliases: [...songAliases, "Haochen Shi", "ToddlerBot", "Motor current", "电机信号估力"],
  },
  panTact: {
    name: "PanTact",
    credit: "Stanford · Amazon FAR · Carnegie Mellon University",
    paperTitle: "PanTact: Teaching Whole-Body Dexterity with a Wearable Contact Interface",
    site: "https://pantact.github.io/",
    paper: "https://arxiv.org/abs/2610.12558",
    aliases: [...songAliases, "Xiaomeng Xu", "Guanya Shi", "全身接触", "Wearable Contact Interface"],
  },
  geoTact: {
    name: "GEOTACT",
    credit: "Columbia University · Stanford University",
    paperTitle: "Tactile-based Object Retrieval From Granular Media",
    site: "https://jxu.ai/geotact/",
    paper: "https://arxiv.org/abs/2402.04536",
    aliases: ["Shuran Song", "Song Shuran", "宋舒然", "Jingxi Xu", "DISCO tactile finger", "颗粒介质"],
  },
});

Object.assign(researchScenes, {
  clipCableRouting: {
    section: "precision",
    title: ["沿线夹布放线缆", "Routing a cable through clips"],
    description: ["沿多个固定线夹布放柔性线缆，检查漏过线夹以及是否卡住。", "Guide a flexible cable along multiple fixed clips, checking for missed clips and jams."],
  },
  drawAndEraseBoard: {
    section: "tabletop",
    title: ["在白板上画图并擦除", "Drawing and erasing on a whiteboard"],
    description: ["保持合适的表面接触力，完成指定笔迹并擦除。不同设置用持笔工具或灵巧手指。", "Maintain surface contact while drawing and erasing a requested pattern. Setups use either a held tool or a fingertip."],
  },
  contactBallRotation: {
    section: "tabletop",
    title: ["保持接触转动球体", "Rotating a ball while maintaining contact"],
    description: ["在支撑和接触约束下绕指定轴转球，比较转角和滑脱。", "Rotate a supported ball around a target axis, measuring rotation and slippage."],
  },
  dexterousInHandReorientation: {
    section: "tabletop",
    title: ["在灵巧手内平移与转动物体", "Translating and rotating an object in a dexterous hand"],
    description: ["用多指协调执行连续的手内平移和旋转指令，观察移动幅度与掉落。", "Use multiple fingers to follow successive in-hand translation and rotation commands, tracking displacement and drops."],
  },
  wholeBodyContactResponse: {
    section: "mobile",
    title: ["人形全身接触响应", "Humanoid response to whole-body contact"],
    description: ["给机器人不同身体部位施加外部接触，观察全身控制器的顺应响应。", "Apply contact at different body surfaces and observe the whole-body controller's compliant response."],
  },
  sweepAndStowWithBody: {
    section: "mobile",
    title: ["用前臂扫入物品并用腿关柜", "Sweeping items with the forearm and closing the cabinet with the leg"],
    description: ["利用前臂把台上的高物体扫进柜内，再用下肢推闭柜门。", "Sweep tall objects into a cabinet with the forearm, then push the cabinet shut with a lower-body surface."],
  },
  graspAndEmbrace: {
    section: "mobile",
    title: ["抱住大件并同时夹取小物", "Supporting a bulky object while grasping a small item"],
    description: ["用手臂支撑大件物体，同时用夹爪抓住另一件小物，并完成同步转移。", "Support a bulky object with the arms while gripping a small item, then transfer both together."],
  },
  carryAndPushWithShins: {
    section: "mobile",
    title: ["抱箱行走并用小腿推箱", "Carrying a box and pushing a second box with the shins"],
    description: ["保持怀中物体稳定，同时用小腿或膝部将地上的大箱推到目标位置。", "Keep the carried object stable while moving a larger floor box with the shins or knees."],
  },
  retrieveBuriedObject: {
    section: "tabletop",
    title: ["从颗粒介质中取出埋藏物体", "Retrieving a buried object from granular media"],
    description: ["在目标被颗粒遮住的情况下，通过触觉探索、推动和抓取把目标取出。", "Explore, push and grasp a target hidden from view by granular media, then lift it out."],
  },
});

researchDemos.push(
  {
    project: "adaptiveCompliance", scene: "objectFlip", categories: ["force"], tags: ["contact", "generalization"],
    zh: "用指尖借助工装边角把物体翻起", en: "Pivoting an item upright against a fixture with one fingertip",
    mode: "evaluation", video: acpMedia + "video4_flipup_results.mp4",
    test: ["改变物体、工装位置与工装稳定性。每种方法合计 100 次，ACP 总体成功率 96%。", "Vary item identity, fixture pose and fixture stability. Each method ran 100 trials; ACP succeeded in 96% overall."],
  },
  {
    project: "adaptiveCompliance", scene: "wiping", categories: ["force"], tags: ["surface", "bimanual", "recovery", "contact"],
    zh: "双臂扶稳花瓶并擦除标记", en: "Holding and wiping a marked vase with two arms",
    mode: "evaluation", video: acpMedia + "video5_wiping_results.mp4",
    test: ["一手固定花瓶，另一手保持擦拭接触。16 个测试覆盖不同花瓶位置、标记大小和外部扰动。", "One arm stabilizes the vase while the other maintains wiping contact. Sixteen tests vary vase location, mark size and disturbances."],
  },
  {
    project: "crDagger", scene: "objectFlip", categories: ["force"], tags: ["sixAxis", "contact", "generalization"],
    zh: "把书架上平放的一本或两本书推立", en: "Flipping one or two books upright on a shelf",
    mode: "evaluation", video: crDaggerMedia + "book_ours_11.mp4",
    test: ["从书下插入指尖，再借力把书推立。20 个评测回合覆盖单本、两本及靠近或远离层板边缘。", "Insert the fingertips under the book, then push it upright. Twenty evaluations cover one or two books, near and far from the shelf edge."],
  },
  {
    project: "crDagger", scene: "industrialBeltAssembly", categories: ["force"], tags: ["sixAxis", "assembly", "deformable"],
    zh: "把工业传动带套到两个滑轮上", en: "Routing a drive belt around two pulleys",
    mode: "evaluation", video: crDaggerMedia + "belt_ours_1.mp4",
    test: ["对准第一只滑轮后，在阻力增大时调整位置与施力，套上第二只滑轮。32 个回合覆盖工装位置和抓取点变化。", "Seat the belt on the first pulley and adapt position and force as resistance rises at the second. Thirty-two rollouts vary fixture pose and grasp location."],
  },
  {
    project: "crDagger", scene: "clipCableRouting", categories: ["force"], tags: ["sixAxis", "deformable", "generalization"],
    zh: "让 USB 线依次经过三个线夹", en: "Routing a USB cable around three clips",
    mode: "evaluation", video: crDaggerMedia + "cable_residual.mp4",
    test: ["改变线材刚度、外观、线夹与固定端位置，检查漏夹或卡夹。论文扩展版的实机评测。", "Vary cable stiffness, appearance, clips and anchor position; check for missed clips or jams. Real-robot evaluation from the extended paper."],
  },
  {
    project: "crDagger", scene: "gears", categories: ["force"], tags: ["sixAxis", "insertion", "assembly"],
    zh: "沿金属轴装入塑料齿轮并同时啮合", en: "Inserting a gear onto a shaft while meshing it with its neighbor",
    mode: "evaluation", video: crDaggerMedia + "gear_residual.mp4",
    test: ["在亚毫米级对准要求下同时满足压入轴与齿轮啮合。论文扩展版的实机评测。", "Seat the gear and mesh it under submillimeter alignment demands. Real-robot evaluation from the extended paper."],
  },
  {
    project: "umiFt", scene: "wiping", categories: ["force"], tags: ["sixAxis", "fingertip", "surface", "generalization"],
    zh: "用指端六轴力反馈擦白板", en: "Wiping a whiteboard with fingertip wrench feedback",
    mode: "evaluation", video: umiFtMedia + "wbw_ours.mp4",
    test: ["同时控制抓住板擦的内力和压在白板上的外力，对照换用更窄板擦、擦拭不足与触发力限。", "Regulate both eraser grip and board contact. Compare narrower erasers, incomplete wiping and force-limit stops."],
  },
  {
    project: "umiFt", scene: "skewerThreading", categories: ["force"], tags: ["sixAxis", "fingertip", "contact", "deformable"],
    zh: "抓稳西葫芦片并推过签尖", en: "Holding and skewering a zucchini slice",
    mode: "evaluation", video: umiFtMedia + "zucchini_ours.mp4",
    test: ["抓力须抵消签尖产生的反力；观察刺穿完成及食材是否从指间滑出。", "Maintain enough grip to resist the skewer reaction force, checking puncture and slippage."],
  },
  {
    project: "umiFt", scene: "skewerThreading", categories: ["force"], tags: ["sixAxis", "fingertip", "contact", "generalization"],
    zh: "在陌生杂乱场景给西葫芦穿签", en: "Skewering zucchini in unseen, cluttered scenes",
    mode: "evaluation", video: umiFtMedia + "in-the-wild-success-trimmed.mp4",
    test: ["同一穿签任务的场景泛化对照，比较使用不同场地示教数据与仅实验室示教数据。", "Generalization condition for the same task, comparing varied in-the-wild demonstrations with laboratory-only data."],
  },
  {
    project: "umiFt", scene: "bulb", categories: ["force"], tags: ["sixAxis", "fingertip", "insertion", "assembly"],
    zh: "靠接触搜索对齐卡口并安装灯泡", en: "Searching by contact and seating a bayonet lightbulb",
    mode: "evaluation", video: umiFtMedia + "bulb_ours.mp4",
    test: ["保持灯泡与灯座接触，搜索卡销开槽方向；观察对准、插入和夹持滑移。", "Maintain bulb–socket contact while locating the bayonet slot, and check alignment, seating and grip slip."],
  },
  {
    project: "museForce", scene: "wiping", categories: ["force"], tags: ["sixAxis", "surface", "generalization"],
    zh: "用未见过的大板擦保持接触擦花瓶", en: "Wiping a vase in contact with an unseen, larger eraser",
    mode: "evaluation", video: museMedia + "rollouts/forward/vase_wiping/muse_big_eraser_success.mp4",
    poster: museMedia + "posters/rollouts/forward/vase_wiping/muse_big_eraser_success.jpg",
    test: ["力觉微调任务。按标记清除和安全接触评分；项目页报告 77% 对比无力觉的 33%。", "Force-finetuning task scored on mark removal and safe contact. The project reports 77%, versus 33% without force/torque."],
  },
  {
    project: "museForce", scene: "partInsertion", categories: ["force"], tags: ["sixAxis", "insertion", "generalization"],
    zh: "对准倾斜夹具插销，降低接触时卡滞", en: "Seating a peg in a tilted fixture with compliant contact",
    mode: "evaluation", video: museMedia + "rollouts/forward/peg_insertion/ours_forward_tilt.mp4",
    poster: museMedia + "posters/rollouts/forward/peg_insertion/ours_forward_tilt.jpg",
    test: ["力觉微调任务。包含倾斜夹具等对准变化，项目页报告 87% 对比无力觉的 60%。", "Force-finetuning task with alignment shifts such as fixture tilt. The project reports 87%, versus 60% without force/torque."],
  },
  {
    project: "museForce", scene: "pickPlaceGeneralization", categories: ["force", "gripper"], tags: ["generalization"],
    zh: "干扰物存在时识别并取放指定目标", en: "Picking and placing a requested object among distractors",
    mode: "evaluation", video: museMedia + "rollouts/forward/pick_and_place/ours_distractor.mp4",
    poster: museMedia + "posters/rollouts/forward/pick_and_place/ours_distractor.jpg",
    test: ["视觉任务的对照。论文报告两个有视觉预训练的设置均为 7.5/10，无预训练为 5/10。", "Visual comparison task. Both pretrained variants score 7.5/10, versus 5/10 without pretraining."],
  },
  {
    project: "museForce", scene: "wiping", categories: ["force"], tags: ["sixAxis", "surface"],
    zh: "加入力觉后回测预训练的擦白板任务", en: "Re-evaluating pretrained whiteboard wiping after adding force",
    mode: "evaluation", video: museMedia + "rollouts/backward/whiteboard_wiping/ours_back_right.mp4",
    poster: museMedia + "posters/rollouts/backward/whiteboard_wiping/ours_back_right.jpg",
    test: ["反向迁移条件。比较加入新传感模态后，未用力觉标注微调的旧任务能否维持擦拭接触。", "Backward-transfer condition testing wiping contact on a pretraining task without task-specific force-labeled finetuning."],
  },
  {
    project: "museForce", scene: "partInsertion", categories: ["force"], tags: ["sixAxis", "insertion"],
    zh: "加入力觉后插接只在预训练见过的方销", en: "Seating a rectangular peg seen only during pretraining",
    mode: "evaluation", video: museMedia + "rollouts/backward/peg_insertion/ours_red_green.mp4",
    poster: museMedia + "posters/rollouts/backward/peg_insertion/ours_red_green.jpg",
    test: ["反向迁移条件。把红色矩形销装入绿色对孔，该配置只出现在预训练阶段。", "Backward-transfer condition: seat the red rectangular peg in the green hole, a configuration seen only during pretraining."],
  },
  {
    project: "museForce", scene: "pickPlaceGeneralization", categories: ["force", "gripper"], tags: ["generalization"],
    zh: "加入力觉后回测把甜椒放入锅内", en: "Re-evaluating placing peppers in a pot after adding force",
    mode: "evaluation", video: museMedia + "rollouts/backward/pick_place_new/muse_pepper_pot_forward.mp4",
    poster: museMedia + "posters/rollouts/backward/pick_place_new/muse_pepper_pot_forward.jpg",
    test: ["反向迁移的视觉取放对照，按语言指定的目的地完成摆放。", "Visual pick-and-place control in the backward-transfer study; place the object at the language-specified destination."],
  },
  {
    project: "minimalistCompliance", scene: "drawAndEraseBoard", categories: ["force", "humanoid"], tags: ["surface", "toolUse", "contact"],
    zh: "ToddlerBot 用持笔工具画星形再擦除", en: "ToddlerBot drawing and erasing a star with a tool",
    mode: "evaluation", video: minimalistMedia + "toddy_draw_wipe_release.mp4",
    robot: ["ToddlerBot 人形机器人", "ToddlerBot humanoid"],
    test: ["由电机电流或电压估算外力。对照位置控制在接触不足或过度施力下的笔迹、擦除和切向跟踪。", "Estimate external wrench from motor current or voltage. Compare drawing, erasing and tangential tracking against position control with low and excessive force."],
  },
  {
    project: "minimalistCompliance", scene: "wiping", categories: ["force", "humanoid"], tags: ["surface", "mobile", "contact"],
    zh: "ToddlerBot 移动到工位并擦拭花瓶", en: "ToddlerBot walking to a vase and wiping it",
    mode: "demo", video: minimalistMedia + "toddy_vase_release.mp4",
    robot: ["ToddlerBot 人形机器人", "ToddlerBot humanoid"],
    test: ["从行走切换到接触擦拭，柔顺控制以电机信号估算外力。", "Transition from locomotion to contact wiping, with external wrench estimated from motor signals."],
  },
  {
    project: "minimalistCompliance", scene: "breakfast", categories: ["force", "humanoid"], tags: ["toolUse", "bimanual", "contact"],
    zh: "扶稳面包并用铲子将煎蛋放到面包上", en: "Stabilizing bread and placing a fried egg with a spatula",
    mode: "evaluation", video: minimalistMedia + "toddy_cook_release.mp4",
    robot: ["ToddlerBot 人形机器人", "ToddlerBot humanoid"],
    test: ["用面包作挡块，控制锅铲的接触力与切向运动。柔顺控制为 80%，位置控制对照为 40%。", "Use the bread as a stopper while controlling spatula contact and tangential motion. Compliance scores 80%; the position-control baseline scores 40%."],
  },
  {
    project: "minimalistCompliance", scene: "contactBallRotation", categories: ["force", "humanoid"], tags: ["bimanual", "contact"],
    zh: "用单手或双手让球体绕指定轴转动", en: "Rotating a ball about a target axis with one or two hands",
    mode: "evaluation", video: minimalistMedia + "toddy_ball_rotate_z_release.mp4",
    robot: ["ToddlerBot 人形机器人", "ToddlerBot humanoid"],
    test: ["项目页给出单手沿 x 轴与双手沿 z 轴两种条件，任务用转角与滑脱评价。", "The project shows one-handed x-axis and two-handed z-axis trials, evaluated through rotation and slippage."],
  },
  {
    project: "minimalistCompliance", scene: "drawAndEraseBoard", categories: ["force", "dexterous"], tags: ["surface", "contact"],
    zh: "LEAP Hand 以手指写字母并擦除", en: "LEAP Hand drawing and erasing letters with its finger",
    mode: "evaluation", video: minimalistMedia + "leap_draw_and_wipe_release.mp4",
    robot: ["LEAP Hand 灵巧手", "LEAP Hand"],
    test: ["用灵巧手执行字母轨迹，观察接触不足或施力过大对跟踪与擦除的影响。", "Follow letter trajectories with a dexterous hand, observing how too little or too much contact force affects tracing and erasing."],
  },
  {
    project: "minimalistCompliance", scene: "dexterousInHandReorientation", categories: ["force", "dexterous"], tags: ["inHand", "contact"],
    zh: "LEAP Hand 连续手内平移和旋转", en: "LEAP Hand executing repeated in-hand translation and rotation",
    mode: "evaluation", video: minimalistMedia + "leap_rotate_4x_release.mp4",
    robot: ["LEAP Hand 灵巧手", "LEAP Hand"],
    test: ["项目页报告平均平移 3.6 cm、旋转 27°，可维持超过三轮连续指令。", "The project reports 3.6 cm translation and 27° rotation on average, with more than three successive command cycles."],
  },
  {
    project: "minimalistCompliance", scene: "wholeBodyContactResponse", categories: ["force", "humanoid"], tags: ["wholeBody", "recovery", "contact", "g1"],
    zh: "Unitree G1 对外部接触力作柔顺响应", en: "Unitree G1 yielding to external contact",
    mode: "demo", video: minimalistMedia + "g1_release.mp4",
    robot: ["Unitree G1 人形机器人", "Unitree G1 humanoid"],
    test: ["用电机信号估计外部载荷并更新控制目标；视频为控制器演示。", "Estimate external loads from motor signals and update control targets; the clip demonstrates the controller."],
  },
  {
    project: "panTact", scene: "sweepAndStowWithBody", categories: ["force", "humanoid"], tags: ["wholeBody", "mobile", "contact"],
    zh: "前臂扫入物品后用腿推关柜门", en: "Sweeping items with the forearm, then pushing a cabinet shut with the leg",
    mode: "evaluation", video: "https://pantact.github.io/video/web/sweep_ours_1_ego.mp4",
    test: ["示教时用可穿戴力传感器标注接触，机器人执行时跟踪二值身体接触目标。端到端成功率 90.63%。", "Wearable force sensors label body contact during demonstrations. Deployment tracks binary body-contact goals; end-to-end success is 90.63%."],
  },
  {
    project: "panTact", scene: "graspAndEmbrace", categories: ["force", "humanoid"], tags: ["wholeBody", "bimanual", "contact"],
    zh: "用手臂夹抱大件，同时用夹爪抓小物", en: "Embracing a bulky object while gripping a small item",
    mode: "evaluation", video: "https://pantact.github.io/video/web/ulnar_ours_1.mp4",
    test: ["改变物体位置和初始姿势，评估能否同时保持手臂支撑与夹爪抓取并完成移动。", "Vary object positions and initial robot posture; test whether arm support and gripper grasp persist through transfer."],
  },
  {
    project: "panTact", scene: "carryAndPushWithShins", categories: ["force", "humanoid"], tags: ["wholeBody", "mobile", "contact"],
    zh: "双臂抱箱，同时用小腿或膝部推另一个箱子", en: "Carrying one box and pushing another with the shins or knees",
    mode: "evaluation", video: "https://pantact.github.io/video/web/dualload_ours_1.mp4",
    test: ["步行并维持抱箱稳定，再施加身体接触完成推箱；全身控制条件报告 90%。", "Walk while stabilizing the carried box and make lower-body contact to push the second box. The whole-body controller reports 90% success."],
  },
  {
    project: "geoTact", scene: "retrieveBuriedObject", categories: ["force", "tactile"], tags: ["fingertip", "generalization", "contact"],
    zh: "用指端接触位置和合力从颗粒中取物", en: "Retrieving an object from granules using fingertip contact positions and net forces",
    mode: "evaluation", video: "https://jxu.ai/geotact/static/videos/web_export/training_trimmed_low_res/cube_1-compress_mp4_1k_kpbs.mp4",
    test: ["只用触觉探索和抓取。策略利用最近十步的接触位置与合力，主评测覆盖训练物体和未见物体。", "Explore and grasp using tactile input only. The policy uses the last ten steps of contact locations and net forces; the main evaluation covers seen and unseen objects."],
  },
);
