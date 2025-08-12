let currentSong = new Audio();
let songs;
let currFolder

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    const formattedMins = String(mins).padStart(2, '0');
    const formattedSecs = String(secs).padStart(2, '0');

    return `${formattedMins}:${formattedSecs}`;
}


async function getSongs(folder) {
    currFolder = folder
    let a = await fetch(`http://127.0.0.1:3000/${folder}/`)
    let response = await a.text();
    let div = document.createElement("div")
    div.innerHTML = response;
    let as = div.getElementsByTagName("a")
    songs = []
    for (let index = 0; index < as.length; index++) {
        const element = as[index]
        if (element.href.endsWith(".mp3")) {
            songs.push(element.href.split(`/${folder}/`)[1])
        }
    }

    //Show all the songs in the playlist
    let songUL = document.querySelector(".songList").getElementsByTagName("ul")[0]
    songUL.innerHTML = ""
    for (const song of songs) {
        songUL.innerHTML += `
        <li data-file="${song}">
            <img height="24" width="24" src="svgs/music.svg" alt="">
            <div class="info">
                <div>${song.replaceAll("%20", " ").replace(/\.mp3$/i, "")}</div>
                <div>Anonymous</div>
            </div>
            <div class="playnow">
                <img height="40" width="40" src="svgs/play.svg" alt="">
            </div>
        </li>`;
    }

    Array.from(document.querySelector(".songList").getElementsByTagName("li")).forEach(e => {
        e.addEventListener("click", () => {
            playMusic(e.dataset.file); // always play original filename with .mp3
        });
    });

}

const playMusic = (track, pause = false) => {
    currentSong.src = `/${currFolder}/` + track
    if (!pause) {
        currentSong.play()
        play.src = "svgs/pause.svg"
    }
    document.querySelector(".songinfo").innerHTML = decodeURI(track).replace(/\.mp3$/i, "");
    document.querySelector(".songtime").innerHTML = "00.00 / 00.00";
    // Avoid NaN duration by waiting for metadata
    currentSong.addEventListener("loadedmetadata", () => {
        document.querySelector(".songtime").innerHTML = `00:00 / ${formatTime(currentSong.duration)}`;
    }, { once: true });
}

async function displayAlbums() {
    let a = await fetch(`http://127.0.0.1:3000/songs/`)
    let response = await a.text();
    let div = document.createElement("div")
    div.innerHTML = response;
    let anchors = div.getElementsByTagName("a")
    let cardContainer = document.querySelector(".cardContainer")
    let array = Array.from(anchors)
    for (let index = 0; index < array.length; index++) {
        const e = array[index];
        if (e.href.includes("/songs")) {
            let folder = e.href.split("/").slice(-2)[0]

            //Get all the meta data of the folders
            let a = await fetch(`http://127.0.0.1:3000/songs/${folder}/info.json`)
            let response = await a.json();
            cardContainer.innerHTML = cardContainer.innerHTML + ` <div data-folder="${folder}" class="card ">
                        <div class="play">
                            <img height="40" width="40" src="svgs/play.svg" alt="" srcset="">
                        </div>
                        <img class="rounded" src="/songs/${folder}/cover.jpeg" alt="">
                        <h2>${response.title}</h2>
                        <p>${response.description}</p>
                    </div>`
        }
    }

    //load a playlist whenever card is clicked
    Array.from(document.getElementsByClassName("card")).forEach(e => {
        e.addEventListener("click", async item => {
            songs = await getSongs(`songs/${item.currentTarget.dataset.folder}`)
        })


    })

    Array.from(document.getElementsByClassName("card")).forEach(e => {
        e.addEventListener("click", async item => {
            let folder = `songs/${item.currentTarget.dataset.folder}`;
            currFolder = folder;

            // Fetch songs without replacing main sidebar list
            let a = await fetch(`http://127.0.0.1:3000/${folder}/`);
            let response = await a.text();
            let div = document.createElement("div");
            div.innerHTML = response;
            let as = div.getElementsByTagName("a");
            songs = [];

            for (let index = 0; index < as.length; index++) {
                const element = as[index];
                if (element.href.endsWith(".mp3")) {
                    songs.push(element.href.split(`/${folder}/`)[1]);
                }
            }

            // Update popup title
            document.getElementById("popupTitle").innerText = decodeURIComponent(folder.split("/").pop());

            // Populate popup song list
            let popupList = document.getElementById("popupSongList");
            popupList.innerHTML = "";
            for (const song of songs) {
                let li = document.createElement("li");
                li.textContent = decodeURI(song).replaceAll("%20", " ").replace(/\.mp3$/i, "");
                li.addEventListener("click", () => {
                    playMusic(song);
                });
                popupList.appendChild(li);
            }

            // Show popup
            document.getElementById("playlistPopup").style.display = "flex";
        });
    });

    // Close popup
    document.getElementById("popupClose").addEventListener("click", () => {
        document.getElementById("playlistPopup").style.display = "none";
    });

    // Optional: Close popup when clicking outside content
    document.getElementById("playlistPopup").addEventListener("click", (e) => {
        if (e.target.id === "playlistPopup") {
            document.getElementById("playlistPopup").style.display = "none";
        }
    });

}

async function main() {

    // Fetch all albums first
    let a = await fetch(`http://127.0.0.1:3000/songs/`)
    let response = await a.text();
    let div = document.createElement("div")
    div.innerHTML = response;
    let anchors = div.getElementsByTagName("a")

    let array = Array.from(anchors)
    let firstFolder = null;

    for (let index = 0; index < array.length; index++) {
        const e = array[index];
        if (e.href.includes("/songs")) {
            firstFolder = e.href.split("/").slice(-2)[0];
            break; // stop after first valid folder
        }
    }

    if (firstFolder) {
        await getSongs(`songs/${firstFolder}`);
        playMusic(songs[0], true);
    }


    //Display all the albums on the page
    displayAlbums()

    //Attach an event listener to play,next and previous
    play.addEventListener("click", () => {
        if (currentSong.paused) {
            currentSong.play()
            play.src = "svgs/pause.svg"
        }
        else {
            currentSong.pause()
            play.src = "svgs/play.svg"
        }
    })

    //Listen for timeupdate event
    currentSong.addEventListener("timeupdate", () => {
        // console.log(currentSong.currentTime, currentSong.duration);
        document.querySelector(".songtime").innerHTML = `${formatTime(currentSong.currentTime)}/${formatTime(currentSong.duration)}`
        document.querySelector(".circle").style.left = (currentSong.currentTime / currentSong.duration) * 100 + "%";
    })

    //Add eventlistener to seekbar
    document.querySelector(".seekbar").addEventListener("click", e => {
        let percent = (e.offsetX / e.target.getBoundingClientRect().width) * 100;
        document.querySelector(".circle").style.left = percent + "%";
        currentSong.currentTime = ((currentSong.duration) * percent) / 100;
    })

    //Add an event listener for hamburger
    document.querySelector(".hamburger").addEventListener("click", e => {
        document.querySelector(".left").style.left = "0"
    })

    //Add an event listener for cross
    document.querySelector(".cross").addEventListener("click", e => {
        document.querySelector(".left").style.left = "-120%"
    })

    // Add an event listener for next song
    next.addEventListener("click", () => {
        currentSong.pause();
        let index = songs.indexOf(currentSong.src.split("/").slice(-1)[0]);

        // Move to next song, or loop back to first
        let nextIndex = (index + 1) % songs.length;
        playMusic(songs[nextIndex]);
    });

    // Add an event listener for previous song
    previous.addEventListener("click", () => {
        currentSong.pause();
        let index = songs.indexOf(currentSong.src.split("/").slice(-1)[0]);

        // Move to previous song, or stay at first if already there
        let prevIndex = (index - 1 + songs.length) % songs.length;
        playMusic(songs[prevIndex]);
    });

    //add event to volume
    document.querySelector(".range").getElementsByTagName("input")[0].addEventListener("change", (e) => {
        console.log("Setting value to ", e.target.value, "/100")
        currentSong.volume = parseInt(e.target.value) / 100
    })

    //add event listener to mute the songs
    document.querySelector(".volume>img").addEventListener("click", e => {
        if (e.target.src.includes("volume.svg")) {
            e.target.src = e.target.src.replace("volume.svg", "mute.svg")
            currentSong.volume = 0
            document.querySelector(".range").getElementsByTagName("input")[0].value = 0
        }
        else {
            e.target.src = e.target.src.replace("mute.svg", "volume.svg")
            currentSong.volume = 0.1
            document.querySelector(".range").getElementsByTagName("input")[0].value = 10

        }
    })
}

main()